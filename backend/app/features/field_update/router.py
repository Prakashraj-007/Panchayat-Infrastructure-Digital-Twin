from fastapi import APIRouter

from app.core.schemas import Saved
from app.features.field_update import service
from app.features.field_update.schemas import FieldUpdate, NearbyAsset, UpdateForm

router = APIRouter()


@router.get("/nearby")
def get_nearby() -> list[NearbyAsset]:
    return service.list_nearby()


@router.get("/forms/{asset_id}")
def get_form(asset_id: str) -> UpdateForm:
    return service.get_form(asset_id)


@router.post("/updates")
def post_update(update: FieldUpdate) -> Saved:
    return service.save_update(update)
