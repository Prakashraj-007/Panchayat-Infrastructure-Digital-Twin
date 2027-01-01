"""Field work, saved in the database as the signed-in user. `asset_id` in the API is the asset's `code`.

The phone makes the ids of inspections, photos and repair requests. It keeps an update until the
server confirms it, so the same one can arrive twice. Every save here first looks for that id.
"""

from datetime import datetime, timezone

from fastapi import HTTPException, UploadFile

from app.core.database import Database
from app.core.errors import not_found
from app.core.photos import save_photo
from app.core.schemas import Saved
from app.features.field_update.checklists import CHECKLISTS
from app.features.field_update.schemas import (
    FieldAsset, FieldTask, FieldUpdate, FinishedTask, NearbyAsset, NewRepairRequest, RoadPart, SavedUpdate, UpdateForm,
)

TASK_COLUMNS = "id,kind,reason,checklist,due_on,assigned_to,assets!inner(code,name,type,active)"


def _any_of(values: list[str]) -> str:
    """A Supabase filter for "one of these". Quotes keep commas and brackets inside a value."""
    safe = (value.replace("\\", "\\\\").replace('"', '\\"') for value in values)
    return "in.(" + ",".join(f'"{value}"' for value in safe) + ")"


def _asset(row: dict) -> FieldAsset:
    return FieldAsset(id=row["code"], name=row["name"], type=row["type"], condition=row["condition"])


def _tasks(db: Database, rows: list[dict]) -> list[FieldTask]:
    """The user's own tasks and the ones nobody has taken."""
    return [
        FieldTask(
            id=t["id"], asset_id=t["assets"]["code"], asset_name=t["assets"]["name"], asset_type=t["assets"]["type"],
            kind=t["kind"], reason=t["reason"], checklist=[str(item) for item in t["checklist"] or []],
            due_on=t["due_on"],
        )
        for t in rows if t["assigned_to"] in (None, db.user.id) and t["assets"]["active"]
    ]


def list_nearby(db: Database, lat: float, lng: float, limit: int = 20) -> list[NearbyAsset]:
    """Nearest first. A split road is listed once; its parts are offered in the form."""
    rows = db.call("nearby_assets", p_lat=lat, p_lng=lng, p_limit=100)
    roads = [r["id"] for r in rows if r["type"] == "road"]
    parts = {
        r["id"] for r in db.select("assets", select="id", id=_any_of(roads), parent_id="not.is.null")
    } if roads else set()
    return [
        NearbyAsset(asset=_asset(row), distance_m=round(row["distance_m"]))
        for row in rows if row["id"] not in parts
    ][:limit]


def list_tasks(db: Database) -> list[FieldTask]:
    """Open tasks, the most overdue first."""
    return _tasks(db, db.select_every(
        "tasks", select=TASK_COLUMNS, status="eq.open", order="due_on.asc.nullslast,id",
    ))


def get_forms(db: Database, asset_ids: list[str]) -> list[UpdateForm]:
    """Several forms at once, so that the phone can keep them for use without a network."""
    assets = db.select(
        "assets", select="id,code,name,type,condition", code=_any_of(asset_ids), active="is.true",
    )
    if not assets:
        return []
    ids = _any_of([a["id"] for a in assets])
    parts = db.select_every(
        "assets_geo", select="id,code,name,condition,parent_id,geojson", parent_id=ids, active="is.true", order="id",
    ) if any(a["type"] == "road" for a in assets) else []
    task_rows = db.select_every(
        "tasks", select=f"asset_id,{TASK_COLUMNS}", status="eq.open", order="due_on.asc.nullslast,id",
        asset_id=_any_of([row["id"] for row in [*assets, *parts]]),
    )
    forms = []
    for asset in assets:
        mine = [p for p in parts if p["parent_id"] == asset["id"] and p["geojson"]["type"] == "LineString"]
        mine.sort(key=lambda p: (len(p["code"]), p["code"]))  # S2 before S10
        wanted = {asset["id"], *(p["id"] for p in mine)}
        forms.append(UpdateForm(
            asset=_asset(asset), checklist=CHECKLISTS[asset["type"]],
            parts=[
                RoadPart(
                    id=p["code"], name=p["name"], condition=p["condition"],
                    line=[(point[0], point[1]) for point in p["geojson"]["coordinates"]],
                )
                for p in mine
            ],
            tasks=_tasks(db, [t for t in task_rows if t["asset_id"] in wanted]),
        ))
    return forms


def get_form(db: Database, asset_id: str) -> UpdateForm:
    forms = get_forms(db, [asset_id])
    if not forms:
        not_found(f"asset {asset_id}")
    return forms[0]


def _insert_once(db: Database, table: str, row: dict, **same: str) -> None:
    """Save a row unless it is already there. `same` names what an earlier row with this id must match."""
    def saved_before() -> bool:
        found = db.select(table, select=",".join(["id", *same]), id=f"eq.{row['id']}")
        if found and any(found[0][column] != value for column, value in same.items()):
            raise HTTPException(409, "This id was already used for something else.")
        return bool(found)

    if saved_before():
        return
    try:
        db.insert(table, row)
    except HTTPException:
        # The same update may have arrived twice at one moment, or the answer may have been lost.
        if not saved_before():
            raise


def save_update(db: Database, update: FieldUpdate) -> SavedUpdate:
    rows = db.select("assets", select="id", code=f"eq.{update.asset_id}")
    if not rows:
        not_found(f"asset {update.asset_id}")
    captured_at = update.captured_at
    if captured_at.tzinfo is None:
        captured_at = captured_at.replace(tzinfo=timezone.utc)
    inspection_id, asset_id = str(update.id), rows[0]["id"]
    _insert_once(db, "inspections", {
        "id": inspection_id,
        "asset_id": asset_id,
        "condition": update.condition,
        "checklist": update.checklist,
        "notes": update.notes.strip() or None,
        "captured_at": captured_at.isoformat(),
    }, asset_id=asset_id, inspected_by=db.user.id)
    return SavedUpdate(saved=True, inspection_id=inspection_id)


def _asset_of(db: Database, inspection_id: str) -> str:
    rows = db.select("inspections", select="asset_id", id=f"eq.{inspection_id}")
    if not rows:
        not_found("this inspection")
    return rows[0]["asset_id"]


def add_photo(
    db: Database, inspection_id: str, photo_id: str, file: UploadFile, captured_at: datetime,
    lat: float | None, lng: float | None, accuracy_m: float | None,
) -> Saved:
    asset_id = _asset_of(db, inspection_id)
    before = db.select("photos", select="inspection_id", id=f"eq.{photo_id}")
    if before:
        if before[0]["inspection_id"] != inspection_id:
            raise HTTPException(409, "This photo id was already used for another inspection.")
        return Saved(saved=True)
    save_photo(
        db, asset_id, file, captured_at, lat, lng, accuracy_m, inspection_id=inspection_id, photo_id=photo_id,
    )
    return Saved(saved=True)


def finish_task(db: Database, task_id: str, done: FinishedTask) -> Saved:
    inspection_id = str(done.inspection_id)
    rows = db.select("tasks", select="kind,status,inspection_id", id=f"eq.{task_id}")
    if not rows:
        not_found("this task")
    task = rows[0]
    if task["status"] == "done" and task["inspection_id"] == inspection_id:
        return Saved(saved=True)
    if task["status"] != "open":
        raise HTTPException(409, "This task is already closed.")
    changes = {"status": "done", "inspection_id": inspection_id}
    if task["kind"] == "rain":
        if done.outcome is None:
            raise HTTPException(400, "Choose what you found after the rain.")
        changes["outcome"] = done.outcome
    if task["kind"] == "warranty" and not db.select(
        "photos", select="id", inspection_id=f"eq.{inspection_id}", review_status="neq.rejected", limit="1",
    ):
        raise HTTPException(400, "A warranty check needs a photo.")
    if not db.update("tasks", changes, id=f"eq.{task_id}", status="eq.open"):
        raise HTTPException(403, "This task is given to someone else, or it was closed just now.")
    return Saved(saved=True)


def save_repair_request(db: Database, request: NewRepairRequest) -> Saved:
    inspection_id = str(request.inspection_id)
    asset_id = _asset_of(db, inspection_id)
    _insert_once(db, "repair_requests", {
        "id": str(request.id),
        "asset_id": asset_id,
        "inspection_id": inspection_id,
        "description": request.description.strip(),
        "severity": request.severity,
    }, inspection_id=inspection_id)
    return Saved(saved=True)
