from datetime import datetime
from uuid import UUID

from fastapi import APIRouter, Depends, File, Form, Query, UploadFile

from app.core.database import Database, get_db
from app.core.schemas import Saved
from app.features.field_update import service
from app.features.field_update.schemas import (
    FieldTask, FieldUpdate, FinishedTask, NearbyAsset, NewRepairRequest, SavedUpdate, UpdateForm,
)

router = APIRouter()


@router.get("/nearby")
def get_nearby(
    lat: float = Query(ge=-90, le=90),
    lng: float = Query(ge=-180, le=180),
    limit: int = Query(default=20, ge=1, le=100),
    db: Database = Depends(get_db),
) -> list[NearbyAsset]:
    return service.list_nearby(db, lat, lng, limit)


@router.get("/tasks")
def get_tasks(db: Database = Depends(get_db)) -> list[FieldTask]:
    return service.list_tasks(db)


@router.get("/forms")
def get_forms(
    ids: list[str] = Query(min_length=1, max_length=60), db: Database = Depends(get_db),
) -> list[UpdateForm]:
    return service.get_forms(db, ids)


@router.get("/forms/{asset_id}")
def get_form(asset_id: str, db: Database = Depends(get_db)) -> UpdateForm:
    return service.get_form(db, asset_id)


@router.post("/updates")
def post_update(update: FieldUpdate, db: Database = Depends(get_db)) -> SavedUpdate:
    return service.save_update(db, update)


@router.post("/inspections/{inspection_id}/photos")
def post_photo(
    inspection_id: UUID,
    photo_id: UUID = Form(alias="photoId"),
    file: UploadFile = File(),
    captured_at: datetime = Form(alias="capturedAt"),
    lat: float | None = Form(default=None, ge=-90, le=90),
    lng: float | None = Form(default=None, ge=-180, le=180),
    accuracy_m: float | None = Form(default=None, alias="accuracyM", ge=0),
    db: Database = Depends(get_db),
) -> Saved:
    return service.add_photo(db, str(inspection_id), str(photo_id), file, captured_at, lat, lng, accuracy_m)


@router.post("/tasks/{task_id}/finish")
def post_finished_task(task_id: UUID, done: FinishedTask, db: Database = Depends(get_db)) -> Saved:
    return service.finish_task(db, str(task_id), done)


@router.post("/repair-requests")
def post_repair_request(request: NewRepairRequest, db: Database = Depends(get_db)) -> Saved:
    return service.save_repair_request(db, request)
