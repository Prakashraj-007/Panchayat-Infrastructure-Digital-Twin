from fastapi import APIRouter

from app.core.schemas import Saved
from app.features.warranty_watch import service
from app.features.warranty_watch.schemas import NoticeDraft, Warranty

router = APIRouter()


@router.get("/warranties")
def get_warranties() -> list[Warranty]:
    return service.list_warranties()


@router.get("/warranties/{asset_id}/notice")
def get_notice(asset_id: str) -> NoticeDraft:
    return service.get_notice(asset_id)


@router.post("/warranties/{asset_id}/inspections")
def post_inspection(asset_id: str) -> Saved:
    return service.plan_inspection(asset_id)
