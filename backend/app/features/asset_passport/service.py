"""Asset list and passport, read from the database. `asset_id` in the API is the asset's `code`."""

from datetime import date, datetime, timedelta, timezone

from fastapi import HTTPException

from app.core.database import Database
from app.core.errors import not_found, not_implemented
from app.core.schemas import Saved
from app.features.asset_passport.schemas import (
    Inspection, NewRepair, OldRecord, OldRecordLink, Passport, PassportAsset, Work,
)

INDIA = timezone(timedelta(hours=5, minutes=30))


def _day(timestamp: str) -> date:
    return datetime.fromisoformat(timestamp).astimezone(INDIA).date()


def _position(geojson: dict) -> tuple[float, float]:
    """One point to show for a point, line or area."""
    points = geojson["coordinates"]
    if geojson["type"] == "Point":
        return points[0], points[1]
    while isinstance(points[0][0], list):
        points = points[0]
    lng, lat = points[len(points) // 2][:2]
    return lng, lat


def _asset(row: dict, panchayats: dict, inspections: list[dict], works: list[dict]) -> PassportAsset:
    panchayat = panchayats[row["panchayat_id"]]
    lng, lat = _position(row["geojson"])
    seen = [_day(i["captured_at"]) for i in inspections if i["asset_id"] == row["id"] and not i["future_dated"]]
    built = next((w for w in works if w["asset_id"] == row["id"] and w["work_type"] == "construction"), {})
    return PassportAsset(
        id=row["code"], name=row["name"], type=row["type"], condition=row["condition"],
        block=panchayat["block"], panchayat=panchayat["name"], lng=lng, lat=lat,
        built_on=row["built_on"], last_inspected_on=max(seen, default=None),
        warranty_ends_on=row["warranty_end"], contractor=built.get("contractor"),
        cost=None if built.get("cost") is None else round(built["cost"]),
        specs={key: str(value) for key, value in (row["specs"] or {}).items()},
    )


PANCHAYATS = ("panchayats", {"select": "id,name,block"})


def _by_id(panchayats: list[dict]) -> dict:
    return {p["id"]: p for p in panchayats}


def list_assets(db: Database) -> list[PassportAsset]:
    rows, panchayats, inspections, works = db.select_all(
        ("assets_geo", {"select": "*", "active": "is.true", "order": "code"}),
        PANCHAYATS,
        ("inspections", {"select": "asset_id,captured_at,future_dated"}),
        ("works", {"select": "asset_id,work_type,contractor,cost"}),
    )
    return [_asset(row, _by_id(panchayats), inspections, works) for row in rows]


def get_passport(db: Database, asset_id: str) -> Passport:
    rows = db.select("assets_geo", select="*", code=f"eq.{asset_id}")
    if not rows:
        not_found(f"asset {asset_id}")
    row = rows[0]
    mine = f"eq.{row['id']}"
    inspections, works, records, panchayats = db.select_all(
        ("inspections", {"select": "*", "asset_id": mine, "order": "captured_at.desc"}),
        ("works", {"select": "*", "asset_id": mine, "order": "start_date.desc.nullslast"}),
        ("old_records", {
            "select": "*",
            "panchayat_id": f"eq.{row['panchayat_id']}",
            "or": f"(asset_id.eq.{row['id']},asset_id.is.null)",
        }),
        PANCHAYATS,
    )
    return Passport(
        asset=_asset(row, _by_id(panchayats), inspections, works),
        inspections=[
            Inspection(
                id=i["id"], asset_id=asset_id, date=_day(i["captured_at"]),
                # The database lets a user read only their own profile.
                inspector=db.user.name if i["inspected_by"] == db.user.id else "Another staff member",
                condition=i["condition"], notes=i["notes"] or "",
            )
            for i in inspections
        ],
        works=[
            Work(
                id=w["id"], asset_id=asset_id, title=w["title"], kind=w["work_type"],
                status="completed" if w["status"] == "completed" else "open",
                started_on=w["start_date"], completed_on=w["end_date"],
                cost=None if w["cost"] is None else round(w["cost"]),
                contractor=w["contractor"], scheme=None,
            )
            for w in works
            if w["status"] != "cancelled"
        ],
        old_records=[
            OldRecord(id=r["id"], title=r["title"], source=r["source"], date=r["record_date"], linked=r["asset_id"] is not None)
            for r in records
        ],
    )


def add_repair(db: Database, asset_id: str, repair: NewRepair) -> Saved:
    if db.user.role == "field":
        raise HTTPException(403, "Only officers can add a repair.")
    rows = db.select("assets", select="id", code=f"eq.{asset_id}")
    if not rows:
        not_found(f"asset {asset_id}")
    db.insert("works", {
        "asset_id": rows[0]["id"],
        "title": repair.title,
        "work_type": repair.kind,
        "status": "in_progress",
        "contractor": repair.contractor.strip() or None,
        "cost": repair.cost,
        "start_date": repair.started_on.isoformat(),
    })
    return Saved(saved=True)


def close_repair(work_id: str) -> Saved:
    not_implemented("closing a repair")


def link_old_record(asset_id: str, link: OldRecordLink) -> Saved:
    not_implemented("linking an old record")
