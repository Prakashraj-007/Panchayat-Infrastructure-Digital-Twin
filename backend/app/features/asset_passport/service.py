"""Asset list and passport, read from the database. `asset_id` in the API is the asset's `code`."""

from datetime import date, datetime, timedelta, timezone

from fastapi import HTTPException, UploadFile

from app.core.auth import officers_only
from app.core.database import Database
from app.core.errors import not_found
from app.core.overlaps import Overlap, find_overlaps, need_reason
from app.core.photos import save_photo
from app.core.places import position
from app.core.roads import SEGMENTS, include_segments
from app.core.schemas import Saved, WorkKind
from app.features.asset_passport.schemas import (
    Approval, CloseRepair, Inspection, NewRepair, OldRecord, OldRecordLink, Passport, PassportAsset, Photo,
    RepairRequest, Work,
)

INDIA = timezone(timedelta(hours=5, minutes=30))


def _day(timestamp: str) -> date:
    return datetime.fromisoformat(timestamp).astimezone(INDIA).date()


def _today() -> date:
    return datetime.now(INDIA).date()


def _photos(db: Database, rows: list[dict]) -> list[Photo]:
    links = db.file_links("photos", [p["path"] for p in rows])
    return [
        Photo(
            id=p["id"], inspection_id=p["inspection_id"], work_id=p["work_id"], stage=p["stage"],
            captured_on=_day(p["captured_at"]), url=links.get(p["path"]), trust_score=p["trust_score"],
            trust_reasons=p["trust_reasons"] or [], review_status=p["review_status"],
        )
        for p in rows
    ]


def _staff(db: Database, **asset: str) -> dict[str, str]:
    """Names by user id. The database gives names only for assets this user can see."""
    return {person["id"]: person["name"] for person in db.call("staff_names", **asset)}


def _asset(row: dict, panchayats: dict, inspections: list[dict], works: list[dict]) -> PassportAsset:
    panchayat = panchayats[row["panchayat_id"]]
    lng, lat = position(row["geojson"])
    seen = [_day(i["captured_at"]) for i in inspections if i["asset_id"] == row["id"] and not i["future_dated"]]
    built = next((w for w in works if w["asset_id"] == row["id"] and w["work_type"] == "construction"), {})
    return PassportAsset(
        id=row["code"], name=row["name"], type=row["type"], condition=row["condition"],
        block=panchayat["block"], panchayat=panchayat["name"], lng=lng, lat=lat,
        built_on=row["built_on"], last_inspected_on=max(seen, default=None),
        warranty_ends_on=row["warranty_end"], contractor=built.get("contractor"),
        cost=None if built.get("cost") is None else round(built["cost"]),
        specs={key: str(value) for key, value in (row["specs"] or {}).items()},
    )


PANCHAYATS = ("panchayats", {"select": "id,name,block"})


def _by_id(panchayats: list[dict]) -> dict:
    return {p["id"]: p for p in panchayats}


def list_assets(db: Database) -> list[PassportAsset]:
    rows, panchayats, inspections, works, segments = db.select_all(
        ("assets_geo", {"select": "*", "active": "is.true", "parent_id": "is.null", "order": "code"}),
        PANCHAYATS,
        ("inspections", {"select": "asset_id,captured_at,future_dated"}),
        ("works", {"select": "asset_id,work_type,contractor,cost"}),
        SEGMENTS,
    )
    road_of = include_segments(rows, segments)
    for i in inspections:
        i["asset_id"] = road_of.get(i["asset_id"], i["asset_id"])
    return [_asset(row, _by_id(panchayats), inspections, works) for row in rows]


def _part(segment: dict | None) -> str | None:
    """Where on the road a segment is, for example "200 m to 400 m"."""
    specs = (segment or {}).get("specs") or {}
    return f"{specs['From']} to {specs['To']}" if "From" in specs and "To" in specs else segment and segment["name"]


def get_passport(db: Database, asset_id: str) -> Passport:
    """A road has one passport, with everything recorded on its segments. A segment's id opens its road."""
    rows = db.select("assets_geo", select="*", code=f"eq.{asset_id}")
    if not rows:
        not_found(f"asset {asset_id}")
    row = rows[0]
    if row["parent_id"]:
        row = db.select("assets_geo", select="*", id=f"eq.{row['parent_id']}")[0]
    asset_id = row["code"]
    segments = {
        s["id"]: s for s in db.select(
            "assets", select="id,parent_id,name,condition,specs", parent_id=f"eq.{row['id']}", active="is.true", order="id",
        )
    } if row["type"] == "road" else {}
    include_segments([row], list(segments.values()))
    mine = f"in.({','.join([row['id'], *segments])})"
    inspections, works, records, photos, panchayats = db.select_all(
        ("inspections", {"select": "*", "asset_id": mine, "order": "captured_at.desc"}),
        ("works", {"select": "*", "asset_id": mine, "order": "start_date.desc.nullslast"}),
        ("old_records", {
            "select": "*",
            "panchayat_id": f"eq.{row['panchayat_id']}",
            "or": f"(asset_id.eq.{row['id']},asset_id.is.null)",
        }),
        ("photos", {"select": "*", "asset_id": mine, "order": "captured_at.desc"}),
        PANCHAYATS,
    )
    # Without an asset the database names everyone whose work this user may see, which covers the segments.
    names = _staff(db) if segments else _staff(db, p_asset=row["id"])
    whole = [{**i, "asset_id": row["id"]} for i in inspections]
    return Passport(
        asset=_asset(row, _by_id(panchayats), whole, works),
        inspections=[
            Inspection(
                id=i["id"], asset_id=asset_id, date=_day(i["captured_at"]),
                inspector=names.get(i["inspected_by"], "Another staff member"),
                condition=i["condition"], notes=i["notes"] or "", part=_part(segments.get(i["asset_id"])),
            )
            for i in inspections
        ],
        works=[
            Work(
                id=w["id"], asset_id=asset_id, title=w["title"], kind=w["work_type"],
                status=w["status"], warranty_ends_on=w["warranty_end"], decision_reason=w["decision_reason"],
                started_on=w["start_date"], completed_on=w["end_date"],
                cost=None if w["cost"] is None else round(w["cost"]),
                contractor=w["contractor"], scheme=None, part=_part(segments.get(w["asset_id"])),
            )
            for w in works
            if w["status"] != "cancelled"
        ],
        old_records=[
            OldRecord(id=r["id"], title=r["title"], source=r["source"], date=r["record_date"], linked=r["asset_id"] is not None)
            for r in records
        ],
        photos=_photos(db, photos),
    )


def _asset_uuid(db: Database, asset_id: str) -> str:
    rows = db.select("assets", select="id", code=f"eq.{asset_id}")
    if not rows:
        not_found(f"asset {asset_id}")
    return rows[0]["id"]


def asset_overlaps(db: Database, asset_id: str, kind: WorkKind, starts_on: date) -> list[Overlap]:
    return find_overlaps(db, _asset_uuid(db, asset_id), kind, starts_on)


def add_repair(db: Database, asset_id: str, repair: NewRepair) -> Saved:
    officers_only(db.user, "add a repair")
    asset = _asset_uuid(db, asset_id)
    need_reason(find_overlaps(db, asset, repair.kind, repair.started_on), repair.reason)
    db.insert("works", {
        "asset_id": asset,
        "title": repair.title,
        "work_type": repair.kind,
        "status": "in_progress",
        "contractor": repair.contractor.strip() or None,
        "cost": repair.cost,
        "start_date": repair.started_on.isoformat(),
        "decision_reason": repair.reason.strip() or None,
    })
    return Saved(saved=True)


def _work(db: Database, work_id: str) -> dict:
    rows = db.select("works", select="*", id=f"eq.{work_id}")
    if not rows:
        not_found("this repair")
    return rows[0]


def _change_work(db: Database, work_id: str, expected: str, changes: dict) -> Saved:
    """`expected` is a status filter, so a repair someone else has just changed is left alone."""
    if not db.update("works", changes, id=f"eq.{work_id}", status=expected):
        raise HTTPException(409, "This repair is not at that step any more. Open the page again.")
    return Saved(saved=True)


def start_repair(db: Database, work_id: str) -> Saved:
    officers_only(db.user, "start a repair")
    _work(db, work_id)
    return _change_work(
        db, work_id, "in.(proposed,approved)", {"status": "in_progress", "start_date": _today().isoformat()}
    )


def add_photo(
    db: Database, work_id: str, file: UploadFile, stage: str, captured_at: datetime,
    lat: float | None, lng: float | None, accuracy_m: float | None,
) -> Saved:
    """An "after" photo on a repair in progress makes the database move it to awaiting_check."""
    work = _work(db, work_id)
    save_photo(
        db, work["asset_id"], file, captured_at, lat, lng, accuracy_m, work_id=work_id, stage=stage,
    )
    return Saved(saved=True)


def close_repair(db: Database, work_id: str, closing: CloseRepair) -> Saved:
    officers_only(db.user, "close a repair")
    work = _work(db, work_id)
    if work["status"] != "awaiting_check":
        raise HTTPException(409, "Add an after photo first. Then the repair can be checked and closed.")
    if closing.completed_on > _today():
        raise HTTPException(400, "The completion date cannot be in the future.")
    if work["start_date"] and closing.completed_on < date.fromisoformat(work["start_date"]):
        raise HTTPException(400, "The completion date is before the start date.")
    if closing.warranty_ends_on and closing.warranty_ends_on <= closing.completed_on:
        raise HTTPException(400, "The warranty must end after the completion date.")
    photos = db.select(
        "photos", select="id", work_id=f"eq.{work_id}", stage="eq.after", review_status="neq.rejected", limit="1"
    )
    if not photos:
        raise HTTPException(409, "Every after photo was rejected. Send the repair back for a new one.")
    return _change_work(db, work_id, "eq.awaiting_check", {
        "status": "completed",
        "end_date": closing.completed_on.isoformat(),
        "cost": closing.cost,
        "warranty_end": closing.warranty_ends_on and closing.warranty_ends_on.isoformat(),
    })


def send_back(db: Database, work_id: str, reason: str) -> Saved:
    """The repair needs a new after photo before it can be checked again. Earlier reasons are kept."""
    officers_only(db.user, "send a repair back")
    earlier = _work(db, work_id)["decision_reason"]
    note = f"Sent back {_today():%d %b %Y}: {reason.strip()}"
    return _change_work(db, work_id, "eq.awaiting_check", {
        "status": "in_progress", "decision_reason": f"{earlier}\n{note}" if earlier else note,
    })


def link_old_record(db: Database, asset_id: str, link: OldRecordLink) -> Saved:
    officers_only(db.user, "link old records")
    rows = db.select("assets", select="id,panchayat_id", code=f"eq.{asset_id}")
    if not rows:
        not_found(f"asset {asset_id}")
    asset = rows[0]
    changed = db.update(
        "old_records", {"asset_id": asset["id"] if link.linked else None},
        id=f"eq.{link.record_id}", panchayat_id=f"eq.{asset['panchayat_id']}",
        asset_id="is.null" if link.linked else f"eq.{asset['id']}",
    )
    if not changed:
        raise HTTPException(409, "Someone else has changed this old record. Open the page again.")
    return Saved(saved=True)


def list_requests(db: Database) -> list[RepairRequest]:
    """Waiting requests first, then the newest."""
    requests, assets = db.select_all(
        ("repair_requests", {"select": "*", "order": "created_at.desc"}),
        ("assets", {"select": "id,code,name,type"}),
    )
    if not requests:
        return []
    inspections = ",".join({r["inspection_id"] for r in requests if r["status"] == "requested"})
    rows = db.select("photos", select="*", inspection_id=f"in.({inspections})") if inspections else []
    photos, names = _photos(db, rows), _staff(db)
    by_id = {a["id"]: a for a in assets}
    return sorted((
        RepairRequest(
            id=r["id"], asset_id=by_id[r["asset_id"]]["code"], asset_name=by_id[r["asset_id"]]["name"],
            asset_type=by_id[r["asset_id"]]["type"], description=r["description"], severity=r["severity"],
            status=r["status"], requested_on=_day(r["created_at"]),
            requested_by=names.get(r["requested_by"], "Another staff member"),
            decided_on=r["decided_at"] and _day(r["decided_at"]), decision_reason=r["decision_reason"],
            photos=[p for p in photos if p.inspection_id == r["inspection_id"]],
        )
        for r in requests
    ), key=lambda r: r.status != "requested")


def _waiting_request(db: Database, request_id: str) -> dict:
    rows = db.select("repair_requests", select="*", id=f"eq.{request_id}")
    if not rows:
        not_found("this request")
    if rows[0]["status"] != "requested":
        raise HTTPException(409, "This request is already decided.")
    return rows[0]


def request_overlaps(db: Database, request_id: str, kind: WorkKind, starts_on: date) -> list[Overlap]:
    return find_overlaps(db, _waiting_request(db, request_id)["asset_id"], kind, starts_on)


def approve_request(db: Database, request_id: str, approval: Approval) -> Saved:
    officers_only(db.user, "approve a repair")
    request = _waiting_request(db, request_id)
    need_reason(find_overlaps(db, request["asset_id"], approval.kind, approval.starts_on), approval.reason)
    db.call(
        "approve_request", p_request=request_id, p_title=approval.title, p_work_type=approval.kind,
        p_contractor=approval.contractor.strip() or None, p_cost=approval.cost,
        p_start=approval.starts_on.isoformat(), p_reason=approval.reason.strip() or None,
    )
    return Saved(saved=True)


def reject_request(db: Database, request_id: str, reason: str) -> Saved:
    officers_only(db.user, "reject a repair")
    _waiting_request(db, request_id)
    if not db.update(
        "repair_requests", {"status": "rejected", "decision_reason": reason.strip()},
        id=f"eq.{request_id}", status="eq.requested",
    ):
        raise HTTPException(409, "This request is already decided.")
    return Saved(saved=True)
