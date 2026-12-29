from datetime import datetime, timedelta, timezone
from uuid import uuid4

from fastapi import HTTPException, UploadFile

from app.core.database import Database
from app.core.errors import not_found
from app.core.photos import save_photo
from app.core.schemas import Saved
from app.features.photo_report.schemas import Confirmation, Defect, NewReport, Report, Road

INDIA = timezone(timedelta(hours=5, minutes=30))
COLUMNS = "*,photos(path,captured_at,assets(code,name))"


def list_roads(db: Database) -> list[Road]:
    rows = db.select("assets", select="code,name", type="eq.road", active="is.true", order="name")
    return [Road(id=r["code"], name=r["name"]) for r in rows]


def _reports(db: Database, rows: list[dict]) -> list[Report]:
    links = db.file_links("photos", [r["photos"]["path"] for r in rows])
    return [
        Report(
            id=r["id"], asset_id=r["photos"]["assets"]["code"], road=r["photos"]["assets"]["name"],
            taken_on=datetime.fromisoformat(r["photos"]["captured_at"]).astimezone(INDIA).date(),
            photo_url=links.get(r["photos"]["path"]), found=r["detections"], suggested=r["suggested"],
            defects=r["detections"] if r["confirmed"] is None else r["confirmed_detections"] or [],
            condition=r["confirmed"] or r["suggested"], notes=r["notes"] or "",
            status="draft" if r["confirmed"] is None else "confirmed",
        )
        for r in rows
    ]


def list_reports(db: Database) -> list[Report]:
    return _reports(db, db.select("ai_results", select=COLUMNS, order="created_at.desc", limit="50"))


def get_report(db: Database, report_id: str) -> Report:
    rows = db.select("ai_results", select=COLUMNS, id=f"eq.{report_id}")
    if not rows:
        not_found("this report")
    return _reports(db, rows)[0]


def look_for_defects(data: bytes) -> list[Defect]:
    """The AI goes here later. See 4-ai-model.md."""
    return []


def suggest(defects: list[Defect]) -> str | None:
    """A proposal to confirm with an officer. Nothing found means no suggestion, not "good"."""
    potholes = sum(d.kind == "D40" for d in defects)
    cracks = len(defects) - potholes
    if potholes >= 3:
        return "critical"
    if potholes or cracks >= 3:
        return "poor"
    return "fair" if cracks else None


def create_draft(
    db: Database, road_id: str, file: UploadFile, captured_at: datetime,
    lat: float | None, lng: float | None, accuracy_m: float | None,
) -> NewReport:
    roads = db.select("assets", select="id", code=f"eq.{road_id}", type="eq.road", active="is.true")
    if not roads:
        not_found(f"road {road_id}")
    photo_id = save_photo(db, roads[0]["id"], file, captured_at, lat, lng, accuracy_m)
    file.file.seek(0)  # save_photo has read the file to its end
    try:
        found = look_for_defects(file.file.read())
    except Exception as error:  # the AI must never stop staff from making a report
        print(f"The defect model failed: {error}")
        found = []
    report_id = str(uuid4())
    db.insert("ai_results", {
        "id": report_id, "photo_id": photo_id,
        "detections": [d.model_dump() for d in found], "suggested": suggest(found),
    })
    return NewReport(id=report_id)


def confirm_report(db: Database, report_id: str, checked: Confirmation) -> Saved:
    get_report(db, report_id)
    changed = db.update(
        "ai_results",
        {
            "confirmed": checked.condition, "notes": checked.notes.strip() or None,
            "confirmed_detections": [d.model_dump() for d in checked.defects],
        },
        id=f"eq.{report_id}", confirmed="is.null",
    )
    if not changed:
        raise HTTPException(409, "Already confirmed, or only an officer or the person who took the photo can confirm it.")
    return Saved(saved=True)
