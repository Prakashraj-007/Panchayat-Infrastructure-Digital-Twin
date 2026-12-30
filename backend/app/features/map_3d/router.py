from fastapi import APIRouter, Depends

from app.core.auth import current_user
from app.core.database import Database, get_db
from app.features.map_3d import service
from app.features.map_3d.schemas import AssetModel

router = APIRouter(dependencies=[Depends(current_user)])


@router.get("/models")
def get_models(db: Database = Depends(get_db)) -> list[AssetModel]:
    return service.list_models(db)
