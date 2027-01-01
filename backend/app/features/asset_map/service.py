"""Assets for the 2D map, read from the database. `id` in the API is the asset's `code`."""

import secrets
from datetime import date, datetime, timedelta, timezone
from uuid import uuid4

from fastapi import HTTPException

from app.core.auth import officers_only
from app.core.database import Database
from app.core.errors import not_found
from app.core.places import position
from app.core.roads import SEGMENTS, include_segments, line_length_m, save_segments, segment_rows
from app.core.schemas import AssetType, Saved
from app.features.asset_map.schemas import MapAsset, NewAsset, NewAssetSaved, Panchayat
from app.features.asset_map.sizes import to_specs

INDIA = timezone(timedelta(hours=5, minutes=30))
TYPE_CODES: dict[AssetType, str] = {
    "road": "RD", "tank": "OT", "drain": "DR", "building": "BL", "pond": "PD", "streetlight": "SL",
}


def list_assets(db: Database) -> list[MapAsset]:
    """The database returns only the assets this user may see."""
    rows, places, inspections, segments = db.select_every_all(
        ("assets_geo", {
            "select": "id,code,name,type,condition,panchayat_id,verified,geojson", "active": "is.true",
            "parent_id": "is.null", "order": "code",  # the road segments layer draws the parts of a road
        }),
        ("panchayats", {"select": "id,name,block", "order": "id"}),
        ("inspections", {"select": "asset_id,captured_at", "future_dated": "is.false", "order": "captured_at,id"}),
        SEGMENTS,
    )
    road_of = include_segments(rows, segments)
    panchayats = {p["id"]: p for p in places}
    inspected: dict[str, date] = {}
    for i in inspections:
        inspected[road_of.get(i["asset_id"], i["asset_id"])] = datetime.fromisoformat(i["captured_at"]).astimezone(INDIA).date()
    assets = []
    for row in rows:
        lng, lat = position(row["geojson"])
        panchayat = panchayats[row["panchayat_id"]]
        assets.append(MapAsset(
            id=row["code"], name=row["name"], type=row["type"], condition=row["condition"],
            block=panchayat["block"], panchayat=panchayat["name"], lng=lng, lat=lat, geometry=row["geojson"],
            last_inspected_on=inspected.get(row["id"]), verified=row["verified"],
        ))
    return assets


def list_panchayats(db: Database) -> list[Panchayat]:
    """The panchayats this user may add assets to. The database checks this again when saving."""
    user = db.user
    rows = db.select_every("panchayats", select="id,name,block", order="name,id")
    return [
        Panchayat(**p) for p in rows
        if user.role == "district"
        or (p["block"] == user.block and (user.role == "block" or p["name"] == user.panchayat))
    ]


def _shape(asset: NewAsset) -> str:
    """The position in the form PostGIS reads: a line for roads and drains, an area for ponds."""
    points = [p for i, p in enumerate(asset.points) if i == 0 or p != asset.points[i - 1]]
    if asset.type == "pond":
        if len(set(points)) < 3:
            raise HTTPException(400, "Mark at least 3 points around the pond.")
        if points[0] != points[-1]:
            points.append(points[0])
        kind, pattern = "POLYGON", "(({}))"
    elif asset.type in ("road", "drain"):
        if len(points) < 2:
            raise HTTPException(400, f"Mark at least 2 points along the {asset.type}.")
        kind, pattern = "LINESTRING", "({})"
    else:
        if len(points) != 1:
            raise HTTPException(400, "Mark one point for this type of asset.")
        kind, pattern = "POINT", "({})"
    return f"SRID=4326;{kind}" + pattern.format(", ".join(f"{lng:.7f} {lat:.7f}" for lng, lat in points))


def new_code(panchayat: str, kind: AssetType) -> str:
    """For example KK-RJ-RD-7F3K. The end is random, because the user cannot see every number in use."""
    letters = [c for c in panchayat.upper() if "A" <= c <= "Z"]
    place = letters[0] + next((c for c in letters[1:] if c not in "AEIOU"), "X") if letters else "XX"
    end = "".join(secrets.choice("23456789ABCDEFGHJKMNPQRSTUVWXYZ") for _ in range(4))
    return f"KK-{place}-{TYPE_CODES[kind]}-{end}"


def _pieces(asset: NewAsset) -> list[NewAsset]:
    """A road can be saved as several assets, each ending where the next one starts."""
    if not asset.cut_at:
        return [asset]
    if asset.type != "road":
        raise HTTPException(400, "Only a road can be saved as separate assets.")
    cuts = [0, *sorted(set(asset.cut_at)), len(asset.points) - 1]
    if cuts[1] <= 0 or cuts[-2] >= cuts[-1]:
        raise HTTPException(400, "A road can only be separated between its two ends.")
    lines = [asset.points[start:end + 1] for start, end in zip(cuts, cuts[1:])]
    if any(line_length_m(line) < 5 for line in lines):
        raise HTTPException(400, "Two of these junctions are too close together. Choose one of them.")
    end = f" (1 of {len(lines)})"
    name = asset.name.strip()[:200 - len(end) - 2]
    return [
        asset.model_copy(update={"points": line, "name": f"{name} ({n} of {len(lines)})"})
        for n, line in enumerate(lines, start=1)
    ]


def add_asset(db: Database, asset: NewAsset) -> NewAssetSaved:
    """An asset added by field staff stays unverified until an officer approves it.

    A road is split into 200 m segments when it is approved, or here when an officer adds it.
    Everything is saved together or not at all.
    """
    pieces = _pieces(asset)
    shapes = [_shape(piece) for piece in pieces]
    specs, problems = to_specs(asset.type, asset.sizes)
    if problems:
        raise HTTPException(400, " ".join(problems))
    panchayat = next((p for p in list_panchayats(db) if p.id == str(asset.panchayat_id)), None)
    if panchayat is None:
        raise HTTPException(403, "You cannot add assets to this panchayat.")
    verified = db.user.role != "field"
    codes: list[str] = []
    while len(codes) < len(pieces):
        if (code := new_code(panchayat.name, asset.type)) not in codes:
            codes.append(code)
    whole, segments = [], []
    for piece, shape, code in zip(pieces, shapes, codes):
        row = {
            "id": str(uuid4()), "code": code, "type": asset.type, "name": piece.name.strip(),
            "panchayat_id": panchayat.id, "parent_id": None, "geometry": shape,
            "inspection_every_days": asset.inspection_every_days, "verified": verified, "specs": specs,
        }
        whole.append(row)
        if asset.type == "road" and verified:
            # A segment has no routine inspections of its own: the road has them.
            segments += [
                {"id": str(uuid4()), "inspection_every_days": None, **s} for s in segment_rows(row, piece.points)
            ]
    db.insert("assets", whole + segments)
    return NewAssetSaved(saved=True, id=codes[0], ids=codes, segments=len(segments), verified=verified)


def _split_approved(db: Database, asset_id: str) -> None:
    """The approval stands even if this fails: an officer can still split the road on its own screen."""
    try:
        rows = db.select("assets_geo", select="*", code=f"eq.{asset_id}", type="eq.road", parent_id="is.null")
        if rows:
            save_segments(db, rows[0])
    except HTTPException:
        pass


def approve_asset(db: Database, asset_id: str) -> Saved:
    """The database lets officers change only assets in their own area."""
    officers_only(db.user, "approve an asset")
    if db.update("assets", {"verified": True}, code=f"eq.{asset_id}", verified="is.false", active="is.true"):
        _split_approved(db, asset_id)
        return Saved(saved=True)
    if not db.select("assets", select="id", code=f"eq.{asset_id}", active="is.true"):
        not_found(f"asset {asset_id}")
    raise HTTPException(409, "This asset is already approved. Open the map again.")
