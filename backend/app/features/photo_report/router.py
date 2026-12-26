from fastapi import APIRouter

from app.core.schemas import Saved
from app.features.photo_report import service
from app.features.photo_report.schemas import DraftReport

router = APIRouter()


@router.get("/reports")
def get_reports() -> list[DraftReport]:
    return service.list_reports()


@router.get("/reports/{report_id}")
def get_report(report_id: str) -> DraftReport:
    return service.get_report(report_id)


@router.post("/drafts")
def post_draft() -> DraftReport:
    return service.create_draft()


@router.post("/reports/{report_id}/confirm")
def post_confirm(report_id: str, report: DraftReport) -> Saved:
    return service.confirm_report(report_id, report)
