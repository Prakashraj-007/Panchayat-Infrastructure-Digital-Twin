from fastapi import APIRouter

from app.core.schemas import Role
from app.features.dashboard import service
from app.features.dashboard.schemas import DashboardSummary

router = APIRouter()


@router.get("/summary")
def get_summary(role: Role) -> DashboardSummary:
    return service.get_summary(role)
