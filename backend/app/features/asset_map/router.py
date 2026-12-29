from fastapi import APIRouter, Depends

from app.core.auth import current_user
from app.core.database import Database, get_db
from app.core.schemas import Saved
from app.features.asset_map import service
from app.features.asset_map.schemas import MapAsset, NewAsset, NewAssetSaved, Panchayat

router = APIRouter(dependencies=[Depends(current_user)])


@router.get("/assets")
def get_assets(db: Database = Depends(get_db)) -> list[MapAsset]:
    return service.list_assets(db)


@router.post("/assets")
def post_asset(asset: NewAsset, db: Database = Depends(get_db)) -> NewAssetSaved:
    return service.add_asset(db, asset)


@router.post("/assets/{asset_id}/verify")
def post_verify(asset_id: str, db: Database = Depends(get_db)) -> Saved:
    return service.approve_asset(db, asset_id)


@router.get("/panchayats")
def get_panchayats(db: Database = Depends(get_db)) -> list[Panchayat]:
    return service.list_panchayats(db)
