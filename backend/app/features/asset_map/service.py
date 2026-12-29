"""Assets for the 2D map, read from the database. `id` in the API is the asset's `code`."""

import secrets
from datetime import date, datetime, timedelta, timezone

from fastapi import HTTPException

from app.core.auth import officers_only
from app.core.database import Database
from app.core.errors import not_found
from app.core.places import position
from app.core.schemas import AssetType, Saved
from app.features.asset_map.schemas import MapAsset, NewAsset, NewAssetSaved, Panchayat

INDIA = timezone(timedelta(hours=5, minutes=30))
TYPE_CODES: dict[AssetType, str] = {
    "road": "RD", "tank": "OT", "drain": "DR", "building": "BL", "pond": "PD", "streetlight": "SL",
}
PAGE = 1000  # Supabase returns at most this many rows for one request


def _every_row(db: Database, table: str, **params: str) -> list[dict]:
    """All rows, page by page. `params` needs an `order` on unique values, so no row is missed."""
    rows: list[dict] = []
    while True:
        page = db.select(table, **params, limit=str(PAGE), offset=str(len(rows)))
        rows += page
        if len(page) < PAGE:
            return rows


def list_assets(db: Database) -> list[MapAsset]:
    """The database returns only the assets this user may see."""
    rows = _every_row(
        db, "assets_geo", select="id,code,name,type,condition,panchayat_id,verified,geojson",
        active="is.true", order="code",
    )
    panchayats = {p["id"]: p for p in _every_row(db, "panchayats", select="id,name,block", order="id")}
    inspected: dict[str, date] = {}
    for i in _every_row(
        db, "inspections", select="asset_id,captured_at", future_dated="is.false", order="captured_at,id",
    ):
        inspected[i["asset_id"]] = datetime.fromisoformat(i["captured_at"]).astimezone(INDIA).date()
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
    rows = _every_row(db, "panchayats", select="id,name,block", order="name,id")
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


def _new_code(panchayat: str, kind: AssetType) -> str:
    """For example KK-RJ-RD-7F3K. The end is random, because the user cannot see every number in use."""
    letters = [c for c in panchayat.upper() if "A" <= c <= "Z"]
    place = letters[0] + next((c for c in letters[1:] if c not in "AEIOU"), "X") if letters else "XX"
    end = "".join(secrets.choice("23456789ABCDEFGHJKMNPQRSTUVWXYZ") for _ in range(4))
    return f"KK-{place}-{TYPE_CODES[kind]}-{end}"


def add_asset(db: Database, asset: NewAsset) -> NewAssetSaved:
    """An asset added by field staff stays unverified until an officer approves it."""
    geometry = _shape(asset)
    panchayat = next((p for p in list_panchayats(db) if p.id == str(asset.panchayat_id)), None)
    if panchayat is None:
        raise HTTPException(403, "You cannot add assets to this panchayat.")
    code, verified = _new_code(panchayat.name, asset.type), db.user.role != "field"
    db.insert("assets", {
        "code": code, "type": asset.type, "name": asset.name.strip(), "panchayat_id": panchayat.id,
        "geometry": geometry, "inspection_every_days": asset.inspection_every_days, "verified": verified,
    })
    return NewAssetSaved(saved=True, id=code, verified=verified)


def approve_asset(db: Database, asset_id: str) -> Saved:
    """The database lets officers change only assets in their own area."""
    officers_only(db.user, "approve an asset")
    if db.update("assets", {"verified": True}, code=f"eq.{asset_id}", verified="is.false", active="is.true"):
        return Saved(saved=True)
    if not db.select("assets", select="id", code=f"eq.{asset_id}", active="is.true"):
        not_found(f"asset {asset_id}")
    raise HTTPException(409, "This asset is already approved. Open the map again.")
