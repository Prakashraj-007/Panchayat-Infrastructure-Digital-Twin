from fastapi import APIRouter, Depends, Query

from app.core.database import Database, get_db
from app.core.schemas import Saved
from app.features.field_update import service
from app.features.field_update.schemas import FieldUpdate, NearbyAsset, UpdateForm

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
def post_update(update: FieldUpdate, db: Database = Depends(get_db)) -> Saved:
    return service.save_update(db, update)
