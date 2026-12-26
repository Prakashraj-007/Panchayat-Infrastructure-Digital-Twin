from fastapi import APIRouter, Depends

from app.core.auth import current_user
from app.core.database import Database, get_db
from app.core.schemas import Saved
from app.features.asset_passport import service
from app.features.asset_passport.schemas import NewRepair, OldRecordLink, Passport, PassportAsset

router = APIRouter(dependencies=[Depends(current_user)])


@router.get("/assets")
def get_assets(db: Database = Depends(get_db)) -> list[PassportAsset]:
    return service.list_assets(db)


@router.get("/assets/{asset_id}")
def get_passport(asset_id: str, db: Database = Depends(get_db)) -> Passport:
    return service.get_passport(db, asset_id)


@router.post("/assets/{asset_id}/repairs")
def post_repair(asset_id: str, repair: NewRepair, db: Database = Depends(get_db)) -> Saved:
    return service.add_repair(db, asset_id, repair)


@router.post("/repairs/{work_id}/close")
def post_close_repair(work_id: str) -> Saved:
    return service.close_repair(work_id)


@router.post("/assets/{asset_id}/old-records")
def post_old_record(asset_id: str, link: OldRecordLink) -> Saved:
    return service.link_old_record(asset_id, link)
