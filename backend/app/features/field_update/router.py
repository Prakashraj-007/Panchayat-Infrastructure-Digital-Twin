from datetime import datetime
from uuid import UUID

from fastapi import APIRouter, Depends, File, Form, Query, UploadFile

from app.core.database import Database, get_db
from app.core.schemas import Saved
from app.features.field_update import service
from app.features.field_update.schemas import (
    CompleteTask, FieldTask, FieldUpdate, NearbyAsset, NewRepairRequest, RoutineTasksResult, SavedUpdate, UpdateForm,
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


@router.get("/forms/{asset_id}")
def get_form(asset_id: str) -> UpdateForm:
    return service.get_form(asset_id)


@router.post("/updates")
def post_update(update: FieldUpdate, db: Database = Depends(get_db)) -> SavedUpdate:
    return service.save_update(db, update)


@router.post("/inspections/{inspection_id}/photos")
def post_photo(
    inspection_id: UUID,
    file: UploadFile = File(),
    captured_at: datetime = Form(alias="capturedAt"),
    lat: float | None = Form(default=None, ge=-90, le=90),
    lng: float | None = Form(default=None, ge=-180, le=180),
    accuracy_m: float | None = Form(default=None, alias="accuracyM", ge=0),
    db: Database = Depends(get_db),
) -> Saved:
    return service.add_photo(db, str(inspection_id), file, captured_at, lat, lng, accuracy_m)


@router.post("/repair-requests")
def post_repair_request(request: NewRepairRequest, db: Database = Depends(get_db)) -> Saved:
    return service.save_repair_request(db, request)


@router.get("/tasks")
def get_tasks(db: Database = Depends(get_db)) -> list[FieldTask]:
    return service.list_tasks(db)


@router.post("/tasks/{task_id}/complete")
def post_complete_task(task_id: UUID, body: CompleteTask, db: Database = Depends(get_db)) -> Saved:
    return service.complete_task(db, str(task_id), body)


@router.post("/tasks/generate-routine")
def post_generate_routine(db: Database = Depends(get_db)) -> RoutineTasksResult:
    return service.generate_routine_tasks(db)
