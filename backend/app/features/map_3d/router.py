from fastapi import APIRouter

from app.features.map_3d import service
from app.features.map_3d.schemas import AssetModel

router = APIRouter()


@router.get("/models")
def get_models() -> list[AssetModel]:
    return service.list_models()
