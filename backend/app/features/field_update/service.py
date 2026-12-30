from datetime import datetime, timezone
from uuid import uuid4

from fastapi import HTTPException, UploadFile

from app.core.database import Database
from app.core.errors import not_found
from app.core.photos import save_photo
from app.core.sample import sample_asset
from app.core.schemas import Saved
from app.features.field_update.schemas import (
    FieldUpdate, NearbyAsset, NearbyAssetSummary, NewRepairRequest, SavedUpdate, UpdateForm,
)


def list_nearby(db: Database, lat: float, lng: float, limit: int = 20) -> list[NearbyAsset]:
    rows = db.call("nearby_assets", p_lat=lat, p_lng=lng, p_limit=limit)
    return [
        NearbyAsset(
            asset=NearbyAssetSummary(
                id=row["code"],
                name=row["name"],
                type=row["type"],
                condition=row["condition"],
            ),
            distance_m=round(row["distance_m"]),
        )
        for row in rows
    ]


def get_form(asset_id: str) -> UpdateForm:
    return UpdateForm(asset=sample_asset(asset_id), checklist=["Example check 1", "Example check 2"])


def save_update(db: Database, update: FieldUpdate) -> SavedUpdate:
    rows = db.select("assets", select="id", code=f"eq.{update.asset_id}")
    if not rows:
        not_found(f"asset {update.asset_id}")
    captured_at = update.captured_at or datetime.now(timezone.utc)
    if captured_at.tzinfo is None:
        captured_at = captured_at.replace(tzinfo=timezone.utc)
    inspection_id = str(uuid4())
    db.insert("inspections", {
        "id": inspection_id,
        "asset_id": rows[0]["id"],
        "condition": update.condition,
        "checklist": update.checklist,
        "notes": update.notes.strip() or None,
        "captured_at": captured_at.isoformat(),
    })
    return SavedUpdate(saved=True, inspection_id=inspection_id)


def add_photo(
    db: Database,
    inspection_id: str,
    file: UploadFile,
    captured_at: datetime,
    lat: float | None,
    lng: float | None,
    accuracy_m: float | None,
) -> Saved:
    rows = db.select("inspections", select="id,asset_id", id=f"eq.{inspection_id}")
    if not rows:
        not_found("this inspection")
    save_photo(
        db,
        rows[0]["asset_id"],
        file,
        captured_at,
        lat,
        lng,
        accuracy_m,
        inspection_id=inspection_id,
    )
    return Saved(saved=True)


def save_repair_request(db: Database, request: NewRepairRequest) -> Saved:
    inspection_id = str(request.inspection_id)
    rows = db.select("inspections", select="id,asset_id", id=f"eq.{inspection_id}")
    if not rows:
        not_found("this inspection")
    asset_id = rows[0]["asset_id"]
    payload: dict[str, str] = {
        "asset_id": asset_id,
        "inspection_id": inspection_id,
        "description": request.description.strip(),
        "severity": request.severity,
    }
    if request.id is not None:
        request_id = str(request.id)
        existing = db.select("repair_requests", select="id,inspection_id", id=f"eq.{request_id}")
        if existing:
            if existing[0]["inspection_id"] != inspection_id:
                raise HTTPException(409, "This request ID was already used for another inspection.")
            return Saved(saved=True)
        payload["id"] = request_id
    db.insert("repair_requests", payload)
    return Saved(saved=True)
