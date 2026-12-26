from app.core.errors import not_found, not_implemented
from app.core.sample import days
from app.core.schemas import Saved
from app.features.photo_report.schemas import DraftReport


def list_reports() -> list[DraftReport]:
    return [
        DraftReport(
            id="PR-103", asset_id="KK-RJ-RD-01", road="Rajakkamangalam main link road", taken_on=days(-3),
            defect="Broken edge", severity="poor", position="Near the culvert",
            description="Example draft from the backend.", status="draft",
        ),
    ]


def get_report(report_id: str) -> DraftReport:
    for report in list_reports():
        if report.id == report_id:
            return report
    not_found(f"report {report_id}")


def create_draft() -> DraftReport:
    """Later: accept the photo, store it, run YOLO and build the draft."""
    not_implemented("making a draft from a photo")


def confirm_report(report_id: str, report: DraftReport) -> Saved:
    not_implemented("confirming a report")
