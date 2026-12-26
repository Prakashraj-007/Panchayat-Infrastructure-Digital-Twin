from fastapi import APIRouter

from app.features.repair_priority import service
from app.features.repair_priority.schemas import RankedRepair

router = APIRouter()


@router.get("/ranking")
def get_ranking() -> list[RankedRepair]:
    return service.list_ranking()
