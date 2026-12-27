from datetime import date, datetime
from typing import Literal
from uuid import UUID

from fastapi import APIRouter, Depends, File, Form, Query, UploadFile

from app.core.auth import current_user
from app.core.database import Database, get_db
from app.core.overlaps import Overlap
from app.core.schemas import Saved, WorkKind
from app.features.asset_passport import service
from app.features.asset_passport.schemas import (
    Approval, CloseRepair, NewRepair, OldRecordLink, Passport, PassportAsset, Reason, RepairRequest,
)

router = APIRouter(dependencies=[Depends(current_user)])


@router.get("/assets")
def get_assets(db: Database = Depends(get_db)) -> list[PassportAsset]:
    return service.list_assets(db)


@router.get("/assets/{asset_id}")
def get_passport(asset_id: str, db: Database = Depends(get_db)) -> Passport:
    return service.get_passport(db, asset_id)


@router.get("/assets/{asset_id}/overlaps")
def get_asset_overlaps(
    asset_id: str, kind: WorkKind, starts_on: date = Query(alias="startsOn"), db: Database = Depends(get_db),
) -> list[Overlap]:
    return service.asset_overlaps(db, asset_id, kind, starts_on)


@router.post("/assets/{asset_id}/repairs")
def post_repair(asset_id: str, repair: NewRepair, db: Database = Depends(get_db)) -> Saved:
    return service.add_repair(db, asset_id, repair)


@router.post("/repairs/{work_id}/start")
def post_start_repair(work_id: UUID, db: Database = Depends(get_db)) -> Saved:
    return service.start_repair(db, str(work_id))


@router.post("/repairs/{work_id}/photos")
def post_photo(
    work_id: UUID,
    file: UploadFile = File(),
    stage: Literal["before", "during", "after"] = Form(),
    captured_at: datetime = Form(alias="capturedAt"),
    lat: float | None = Form(default=None, ge=-90, le=90),
    lng: float | None = Form(default=None, ge=-180, le=180),
    accuracy_m: float | None = Form(default=None, alias="accuracyM", ge=0),
    db: Database = Depends(get_db),
) -> Saved:
    return service.add_photo(db, str(work_id), file, stage, captured_at, lat, lng, accuracy_m)


@router.post("/repairs/{work_id}/close")
def post_close_repair(work_id: UUID, closing: CloseRepair, db: Database = Depends(get_db)) -> Saved:
    return service.close_repair(db, str(work_id), closing)


@router.post("/repairs/{work_id}/send-back")
def post_send_back(work_id: UUID, body: Reason, db: Database = Depends(get_db)) -> Saved:
    return service.send_back(db, str(work_id), body.reason)


@router.post("/assets/{asset_id}/old-records")
def post_old_record(asset_id: str, link: OldRecordLink, db: Database = Depends(get_db)) -> Saved:
    return service.link_old_record(db, asset_id, link)


@router.get("/requests")
def get_requests(db: Database = Depends(get_db)) -> list[RepairRequest]:
    return service.list_requests(db)


@router.get("/requests/{request_id}/overlaps")
def get_request_overlaps(
    request_id: UUID, kind: WorkKind, starts_on: date = Query(alias="startsOn"), db: Database = Depends(get_db),
) -> list[Overlap]:
    return service.request_overlaps(db, str(request_id), kind, starts_on)


@router.post("/requests/{request_id}/approve")
def post_approve_request(request_id: UUID, approval: Approval, db: Database = Depends(get_db)) -> Saved:
    return service.approve_request(db, str(request_id), approval)


@router.post("/requests/{request_id}/reject")
def post_reject_request(request_id: UUID, body: Reason, db: Database = Depends(get_db)) -> Saved:
    return service.reject_request(db, str(request_id), body.reason)
