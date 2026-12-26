"""Finds earlier works that a new work may repeat. The rules are in `work_overlaps` in docs/schema.sql."""

from datetime import date
from typing import Literal

from fastapi import HTTPException

from app.core.database import Database
from app.core.places import position
from app.core.schemas import ApiModel, AssetType, Condition, WorkKind


class OverlapAsset(ApiModel):
    id: str
    name: str
    type: AssetType
    condition: Condition | None
    lng: float
    lat: float


class Overlap(ApiModel):
    id: str
    asset: OverlapAsset
    existing_work: str
    work_date: date | None
    cost: int | None
    distance_m: int
    strength: Literal["Strong match", "Possible match"]
    reasons: list[str]


def to_overlap(row: dict, kind: str | None, on: date) -> Overlap:
    """`kind` is the type of the new work, or None when it is not known."""
    same_kind = row["work_type"] is not None and row["work_type"] == kind
    warranty = row["warranty_end"] and date.fromisoformat(row["warranty_end"]) >= on
    metres = round(row["distance_m"])
    reasons = ["Same asset, or part of the same road" if row["same_asset"] else f"{metres} m away"]
    if same_kind:
        reasons.append("Same type of work")
    if row["status"] and row["status"] != "completed":
        reasons.append("The earlier work is still open")
    if warranty:
        reasons.append(f"Under warranty until {date.fromisoformat(row['warranty_end']):%d %b %Y}")
    lng, lat = position(row["geojson"])
    return Overlap(
        id=row["work_id"] or f"warranty-{row['asset_id']}",
        asset=OverlapAsset(
            id=row["asset_code"], name=row["asset_name"], type=row["asset_type"], condition=row["condition"],
            lng=lng, lat=lat,
        ),
        existing_work=row["title"] or "Asset still under warranty",
        work_date=row["end_date"] or row["start_date"],
        cost=None if row["cost"] is None else round(row["cost"]),
        distance_m=metres,
        strength="Strong match" if row["same_asset"] and (same_kind or warranty) else "Possible match",
        reasons=reasons,
    )


def find_overlaps(db: Database, asset_uuid: str, kind: WorkKind, on: date) -> list[Overlap]:
    rows = db.call("work_overlaps", p_asset=asset_uuid, p_work_type=kind, p_on=on.isoformat())
    found = [to_overlap(row, kind, on) for row in rows]
    return sorted(found, key=lambda o: (o.strength != "Strong match", o.distance_m))


def need_reason(overlaps: list[Overlap], reason: str) -> None:
    """The check never blocks a work. It only asks the officer to write down why."""
    if overlaps and not reason.strip():
        raise HTTPException(409, "This may repeat earlier work or a warranty. Write a reason to continue.")
