from fastapi import APIRouter

from app.features.road_segments import service
from app.features.road_segments.schemas import SegmentedRoad

router = APIRouter()


@router.get("/roads")
def get_roads() -> list[SegmentedRoad]:
    return service.list_roads()
