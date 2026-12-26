from fastapi import APIRouter

from app.core.schemas import Asset, Saved
from app.features.asset_passport import service
from app.features.asset_passport.schemas import NewRepair, OldRecordLink, Passport

router = APIRouter()


@router.get("/assets")
def get_assets() -> list[Asset]:
    return service.list_assets()


@router.get("/assets/{asset_id}")
def get_passport(asset_id: str) -> Passport:
    return service.get_passport(asset_id)


@router.post("/assets/{asset_id}/repairs")
def post_repair(asset_id: str, repair: NewRepair) -> Saved:
    return service.add_repair(asset_id, repair)


@router.post("/repairs/{work_id}/close")
def post_close_repair(work_id: str) -> Saved:
    return service.close_repair(work_id)


@router.post("/assets/{asset_id}/old-records")
def post_old_record(asset_id: str, link: OldRecordLink) -> Saved:
    return service.link_old_record(asset_id, link)
