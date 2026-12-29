from fastapi import APIRouter, Depends

from app.core.auth import current_user
from app.core.database import Database, get_db
from app.features.dashboard import service
from app.features.dashboard.schemas import DashboardSummary, ListItem, ListKind

router = APIRouter(dependencies=[Depends(current_user)])


@router.get("/summary")
def get_summary(db: Database = Depends(get_db)) -> DashboardSummary:
    return service.get_summary(db)


@router.get("/lists/{kind}")
def get_list(kind: ListKind, db: Database = Depends(get_db)) -> list[ListItem]:
    return service.get_list(db, kind)
