from fastapi import APIRouter, Depends

from app.core.database import Database, get_db
from app.features.road_segments import service
from app.features.road_segments.schemas import SegmentedRoad, SplitResult

router = APIRouter()


@router.get("/roads")
def get_roads(db: Database = Depends(get_db)) -> list[SegmentedRoad]:
    return service.list_roads(db)


@router.post("/roads/{asset_id}/split")
def post_split_road(asset_id: str, db: Database = Depends(get_db)) -> SplitResult:
    return service.split_road(db, asset_id)
