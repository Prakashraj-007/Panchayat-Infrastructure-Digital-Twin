from fastapi import APIRouter

from app.core.schemas import Saved
from app.features.rain_inspections import service
from app.features.rain_inspections.schemas import FinishedInspection, RainPlan

router = APIRouter()


@router.get("/simulation")
def get_simulation() -> RainPlan:
    return service.simulate()


@router.post("/inspections")
def post_inspection(inspection: FinishedInspection) -> Saved:
    return service.finish_inspection(inspection)
