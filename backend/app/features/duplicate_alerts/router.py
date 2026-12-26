from fastapi import APIRouter

from app.features.duplicate_alerts import service
from app.features.duplicate_alerts.schemas import OverlapWarning, ProposedWork

router = APIRouter()


@router.get("/warnings")
def get_warnings() -> list[OverlapWarning]:
    return service.list_warnings()


@router.post("/check")
def post_check(work: ProposedWork) -> list[OverlapWarning]:
    return service.check_work(work)
