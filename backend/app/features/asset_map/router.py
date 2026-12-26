from fastapi import APIRouter

from app.core.schemas import Asset, Saved
from app.features.asset_map import service
from app.features.asset_map.schemas import NewAsset

router = APIRouter()


@router.get("/assets")
def get_assets() -> list[Asset]:
    return service.list_assets()


@router.post("/assets")
def post_asset(asset: NewAsset) -> Saved:
    return service.add_asset(asset)
