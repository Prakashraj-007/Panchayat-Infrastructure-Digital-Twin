"""Daily job: adds a routine inspection task for each asset that is due. See app/jobs.py."""

from datetime import date, datetime, timedelta, timezone

from fastapi import HTTPException

from app.core.server import ServerDatabase

INDIA = timezone(timedelta(hours=5, minutes=30))
DAYS_AHEAD = 7  # staff see the task a week before its date
BATCH = 500


def _day(timestamp: str) -> date:
    return datetime.fromisoformat(timestamp).astimezone(INDIA).date()


def due_tasks(assets: list[dict], inspections: list[dict], tasks: list[dict], today: date) -> list[dict]:
    """The due date follows the newest inspection, as on the dashboard. A cancelled task skips one turn."""
    open_for = {t["asset_id"] for t in tasks if t["status"] == "open"}
    last: dict[str, date] = {}
    for asset_id, day in [
        *((i["asset_id"], _day(i["captured_at"])) for i in inspections),
        *((t["asset_id"], date.fromisoformat(t["due_on"])) for t in tasks if t["status"] == "cancelled" and t["due_on"]),
    ]:
        last[asset_id] = max(last.get(asset_id, day), day)
    rows = []
    for a in assets:
        every = a["inspection_every_days"]
        due = last.get(a["id"], _day(a["created_at"])) + timedelta(days=every)
        if a["id"] not in open_for and due <= today + timedelta(days=DAYS_AHEAD):
            rows.append({
                "asset_id": a["id"], "kind": "routine", "due_on": due.isoformat(),
                "reason": "Inspect every day" if every == 1 else f"Inspect every {every} days",
            })
    return rows


def run_daily(db: ServerDatabase, today: date) -> str:
    rows = due_tasks(
        db.select("assets", select="id,created_at,inspection_every_days", active="is.true", verified="is.true",
                  inspection_every_days="not.is.null"),
        db.select("inspections", select="id,asset_id,captured_at", future_dated="is.false"),
        db.select("tasks", select="id,asset_id,status,due_on", kind="eq.routine", status="in.(open,cancelled)"),
        today,
    )
    added = 0
    for start in range(0, len(rows), BATCH):
        batch = rows[start:start + BATCH]
        try:
            db.insert("tasks", batch)
            added += len(batch)
        except HTTPException:  # one is already there, and a list is saved whole or not at all
            added += sum(db.insert_new("tasks", row) for row in batch)
    return f"{added} task{'' if added == 1 else 's'} added"
