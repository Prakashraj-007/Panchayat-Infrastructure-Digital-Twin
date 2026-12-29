from datetime import datetime
from uuid import UUID

from fastapi import APIRouter, Depends, File, Form, UploadFile

from app.core.database import Database, get_db
from app.core.schemas import Saved
from app.features.photo_report import service
from app.features.photo_report.schemas import Confirmation, NewReport, Report, Road

router = APIRouter()


@router.get("/roads")
def get_roads(db: Database = Depends(get_db)) -> list[Road]:
    return service.list_roads(db)


@router.get("/reports")
def get_reports(db: Database = Depends(get_db)) -> list[Report]:
    return service.list_reports(db)


@router.get("/reports/{report_id}")
def get_report(report_id: UUID, db: Database = Depends(get_db)) -> Report:
    return service.get_report(db, str(report_id))


@router.post("/drafts")
def post_draft(
    file: UploadFile = File(),
    road_id: str = Form(alias="roadId"),
    captured_at: datetime = Form(alias="capturedAt"),
    lat: float | None = Form(default=None, ge=-90, le=90),
    lng: float | None = Form(default=None, ge=-180, le=180),
    accuracy_m: float | None = Form(default=None, alias="accuracyM", ge=0),
    db: Database = Depends(get_db),
) -> NewReport:
    return service.create_draft(db, road_id, file, captured_at, lat, lng, accuracy_m)


@router.post("/reports/{report_id}/confirm")
def post_confirm(report_id: UUID, checked: Confirmation, db: Database = Depends(get_db)) -> Saved:
    return service.confirm_report(db, str(report_id), checked)
