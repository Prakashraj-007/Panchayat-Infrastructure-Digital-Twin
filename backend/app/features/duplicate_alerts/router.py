from fastapi import APIRouter, Depends

from app.core.database import Database, get_db
from app.core.overlaps import Overlap
from app.core.schemas import Saved
from app.features.duplicate_alerts import service
from app.features.duplicate_alerts.schemas import AssetChoice, OpenWorkWarning, ProposedWork

router = APIRouter()


@router.get("/assets")
def get_assets(db: Database = Depends(get_db)) -> list[AssetChoice]:
    return service.list_assets(db)


@router.get("/warnings")
def get_warnings(db: Database = Depends(get_db)) -> list[OpenWorkWarning]:
    return service.list_warnings(db)


@router.post("/check")
def post_check(work: ProposedWork, db: Database = Depends(get_db)) -> list[Overlap]:
    return service.check_work(db, work)


@router.post("/works")
def post_work(work: ProposedWork, db: Database = Depends(get_db)) -> Saved:
    return service.approve_work(db, work)
