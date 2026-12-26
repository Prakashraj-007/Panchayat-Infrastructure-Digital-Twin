from datetime import date

from app.core.auth import officers_only
from app.core.database import Database
from app.core.errors import not_found
from app.core.overlaps import Overlap, find_overlaps, need_reason, to_overlap
from app.core.schemas import Saved
from app.features.duplicate_alerts.schemas import AssetChoice, OpenWorkWarning, ProposedWork


def list_assets(db: Database) -> list[AssetChoice]:
    rows = db.select("assets", select="code,name,type", active="is.true", order="name")
    return [AssetChoice(id=r["code"], name=r["name"], type=r["type"]) for r in rows]


def list_warnings(db: Database) -> list[OpenWorkWarning]:
    return [
        OpenWorkWarning(
            id=f"{row['for_work']}-{row['work_id'] or row['asset_id']}",
            work_title=row["for_title"], work_asset_id=row["for_code"], reason=row["for_reason"],
            overlap=to_overlap(row, row["for_type"], date.today()),
        )
        for row in db.call("open_work_overlaps")
    ]


def _asset_uuid(db: Database, code: str) -> str:
    rows = db.select("assets", select="id", code=f"eq.{code}")
    if not rows:
        not_found(f"asset {code}")
    return rows[0]["id"]


def check_work(db: Database, work: ProposedWork) -> list[Overlap]:
    return find_overlaps(db, _asset_uuid(db, work.asset_id), work.kind, work.starts_on)


def approve_work(db: Database, work: ProposedWork) -> Saved:
    """Checks again, so a work entered by someone else in the meantime is not missed."""
    officers_only(db.user, "approve a work")
    asset = _asset_uuid(db, work.asset_id)
    need_reason(find_overlaps(db, asset, work.kind, work.starts_on), work.reason)
    db.insert("works", {
        "asset_id": asset, "title": work.title, "work_type": work.kind, "status": "approved",
        "cost": work.cost, "start_date": work.starts_on.isoformat(),
        "decision_reason": work.reason.strip() or None,
    })
    return Saved(saved=True)
