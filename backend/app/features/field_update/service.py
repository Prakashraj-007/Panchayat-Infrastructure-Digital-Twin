from datetime import date, datetime, timedelta, timezone
from hashlib import sha256
from uuid import uuid4

from fastapi import HTTPException, UploadFile

from app.core.auth import officers_only
from app.core.database import Database
from app.core.errors import not_found
from app.core.photos import MAX_BYTES, save_photo
from app.core.sample import sample_asset
from app.core.schemas import Saved
from app.features.field_update.schemas import (
    CompleteTask, FieldTask, FieldUpdate, NearbyAsset, NearbyAssetSummary, NewRepairRequest,
    RoutineTasksResult, SavedUpdate, UpdateForm,
)

INDIA = timezone(timedelta(hours=5, minutes=30))


def _today() -> date:
    return datetime.now(INDIA).date()


def _day(timestamp: str) -> date:
    return datetime.fromisoformat(timestamp).astimezone(INDIA).date()


def list_nearby(db: Database, lat: float, lng: float, limit: int = 20) -> list[NearbyAsset]:
    rows = db.call("nearby_assets", p_lat=lat, p_lng=lng, p_limit=limit)
    return [
        NearbyAsset(
            asset=NearbyAssetSummary(
                id=row["code"],
                name=row["name"],
                type=row["type"],
                condition=row["condition"],
            ),
            distance_m=round(row["distance_m"]),
        )
        for row in rows
    ]


def get_form(asset_id: str) -> UpdateForm:
    return UpdateForm(asset=sample_asset(asset_id), checklist=["Example check 1", "Example check 2"])


def save_update(db: Database, update: FieldUpdate) -> SavedUpdate:
    rows = db.select("assets", select="id", code=f"eq.{update.asset_id}")
    if not rows:
        not_found(f"asset {update.asset_id}")
    asset_uuid = rows[0]["id"]
    inspection_id = str(update.id) if update.id is not None else str(uuid4())
    if update.id is not None:
        existing = db.select("inspections", select="id,asset_id", id=f"eq.{inspection_id}")
        if existing:
            if existing[0]["asset_id"] != asset_uuid:
                raise HTTPException(409, "This inspection ID was already used for another asset.")
            return SavedUpdate(saved=True, inspection_id=inspection_id)
    captured_at = update.captured_at or datetime.now(timezone.utc)
    if captured_at.tzinfo is None:
        captured_at = captured_at.replace(tzinfo=timezone.utc)
    db.insert("inspections", {
        "id": inspection_id,
        "asset_id": asset_uuid,
        "condition": update.condition,
        "checklist": update.checklist,
        "notes": update.notes.strip() or None,
        "captured_at": captured_at.isoformat(),
    })
    return SavedUpdate(saved=True, inspection_id=inspection_id)


def add_photo(
    db: Database,
    inspection_id: str,
    file: UploadFile,
    captured_at: datetime,
    lat: float | None,
    lng: float | None,
    accuracy_m: float | None,
) -> Saved:
    rows = db.select("inspections", select="id,asset_id", id=f"eq.{inspection_id}")
    if not rows:
        not_found("this inspection")
    data = file.file.read(MAX_BYTES + 1)
    if len(data) <= MAX_BYTES:
        digest = sha256(data).hexdigest()
        existing = db.select(
            "photos",
            select="id",
            inspection_id=f"eq.{inspection_id}",
            file_hash=f"eq.{digest}",
            limit="1",
        )
        if existing:
            return Saved(saved=True)
    file.file.seek(0)
    save_photo(
        db,
        rows[0]["asset_id"],
        file,
        captured_at,
        lat,
        lng,
        accuracy_m,
        inspection_id=inspection_id,
    )
    return Saved(saved=True)


def save_repair_request(db: Database, request: NewRepairRequest) -> Saved:
    inspection_id = str(request.inspection_id)
    rows = db.select("inspections", select="id,asset_id", id=f"eq.{inspection_id}")
    if not rows:
        not_found("this inspection")
    asset_id = rows[0]["asset_id"]
    payload: dict[str, str] = {
        "asset_id": asset_id,
        "inspection_id": inspection_id,
        "description": request.description.strip(),
        "severity": request.severity,
    }
    if request.id is not None:
        request_id = str(request.id)
        existing = db.select("repair_requests", select="id,inspection_id", id=f"eq.{request_id}")
        if existing:
            if existing[0]["inspection_id"] != inspection_id:
                raise HTTPException(409, "This request ID was already used for another inspection.")
            return Saved(saved=True)
        payload["id"] = request_id
    db.insert("repair_requests", payload)
    return Saved(saved=True)


def list_tasks(db: Database) -> list[FieldTask]:
    tasks, assets = db.select_all(
        ("tasks", {"select": "id,asset_id,kind,reason,due_on,assigned_to", "status": "eq.open"}),
        ("assets", {"select": "id,code,name,type"}),
    )
    by_id = {a["id"]: a for a in assets}
    today = _today()
    mine = [
        t for t in tasks
        if t["asset_id"] in by_id and (t.get("assigned_to") is None or t["assigned_to"] == db.user.id)
    ]
    items = [
        FieldTask(
            id=t["id"],
            asset_id=by_id[t["asset_id"]]["code"],
            asset_name=by_id[t["asset_id"]]["name"],
            asset_type=by_id[t["asset_id"]]["type"],
            kind=t["kind"],
            reason=t["reason"],
            due_on=date.fromisoformat(t["due_on"]) if t.get("due_on") else None,
            overdue=bool(t.get("due_on") and date.fromisoformat(t["due_on"]) < today),
        )
        for t in mine
    ]
    items.sort(key=lambda item: (item.due_on is None, item.due_on or date.max, item.asset_id))
    return items


def complete_task(db: Database, task_id: str, body: CompleteTask) -> Saved:
    rows = db.select("tasks", select="id,asset_id,kind,status", id=f"eq.{task_id}")
    if not rows:
        not_found("this task")
    task = rows[0]
    if task["status"] != "open":
        raise HTTPException(409, "This task is no longer open.")

    inspection_id = str(body.inspection_id)
    inspections = db.select("inspections", select="id,asset_id", id=f"eq.{inspection_id}")
    if not inspections or inspections[0]["asset_id"] != task["asset_id"]:
        raise HTTPException(400, "The inspection does not belong to this task's asset.")

    changes: dict[str, str] = {"status": "done", "inspection_id": inspection_id}
    if task["kind"] == "rain":
        if body.outcome is None:
            raise HTTPException(400, "Choose an outcome to complete a rain task.")
        changes["outcome"] = body.outcome

    updated = db.update("tasks", changes, id=f"eq.{task_id}", status="eq.open")
    if not updated:
        raise HTTPException(409, "Could not complete this task. It may already be closed or assigned to someone else.")
    return Saved(saved=True)


def generate_routine_tasks(db: Database) -> RoutineTasksResult:
    officers_only(db.user, "create routine tasks")
    assets, open_routine, inspections = db.select_all(
        ("assets", {"select": "id,inspection_every_days", "active": "is.true", "inspection_every_days": "not.is.null"}),
        ("tasks", {"select": "asset_id", "kind": "eq.routine", "status": "eq.open"}),
        ("inspections", {"select": "asset_id,captured_at,future_dated", "future_dated": "is.false"}),
    )
    already_open = {t["asset_id"] for t in open_routine}
    last_seen: dict[str, date] = {}
    for insp in inspections:
        day = _day(insp["captured_at"])
        aid = insp["asset_id"]
        if aid not in last_seen or day > last_seen[aid]:
            last_seen[aid] = day

    today = _today()
    created = 0
    skipped = 0
    for asset in assets:
        aid = asset["id"]
        every = asset["inspection_every_days"]
        if not every or aid in already_open:
            skipped += 1
            continue
        prev = last_seen.get(aid)
        due_on = (prev + timedelta(days=every)) if prev else today
        if prev is not None and due_on > today:
            skipped += 1
            continue
        db.insert("tasks", {
            "asset_id": aid,
            "kind": "routine",
            "reason": f"Routine inspection (every {every} days)",
            "due_on": due_on.isoformat(),
            "checklist": [],
        })
        created += 1
    return RoutineTasksResult(created=created, skipped=skipped)
