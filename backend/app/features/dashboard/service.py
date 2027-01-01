"""Dashboard numbers, counted from the rows the signed-in user may see."""

from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from datetime import date, datetime, timedelta, timezone
from typing import get_args

from app.core.database import Database
from app.core.roads import include_segments
from app.core.schemas import AssetType
from app.features.dashboard.schemas import (
    Alert, AreaRow, ConditionCounts, Counts, DashboardSummary, ListItem, ListKind, MonthAmount, TypeCounts,
)

INDIA = timezone(timedelta(hours=5, minutes=30))
WARRANTY_DAYS = 60
GOOD_SCORE = 70  # the same limit as docs/member-4/2-evidence-score.md
MONTHS = 6
WORK_STATUS = {
    "proposed": "Proposed", "approved": "Approved", "in_progress": "In progress", "awaiting_check": "Waiting for a check",
}
TASK_KIND = {"warranty": "Warranty check", "rain": "Rain check", "routine": "Routine inspection"}


def _day(timestamp: str) -> date:
    return datetime.fromisoformat(timestamp).astimezone(INDIA).date()


def _show(day: date) -> str:
    return f"{day.day} {day:%b %Y}"


class Records:
    """Everything the numbers and the lists are made from."""

    def __init__(self, db: Database, today: date):
        self.today, self.user = today, db.user
        with ThreadPoolExecutor() as pool:
            assets, inspections, works, tasks, photos = pool.map(lambda q: db.select_every(q[0], **q[1]), [
                ("assets", {
                    "select": "id,code,name,type,condition,parent_id,verified,warranty_end,inspection_every_days,"
                              "created_at,panchayats(name,block)",
                    "active": "is.true", "order": "name,id",
                }),
                ("inspections", {
                    "select": "id,asset_id,condition,captured_at", "future_dated": "is.false",
                    "order": "captured_at.desc,id",
                }),
                ("works", {
                    "select": "id,asset_id,title,status,cost,start_date,end_date,warranty_end",
                    "status": "neq.cancelled", "order": "created_at.desc,id",
                }),
                ("tasks", {
                    "select": "id,asset_id,kind,reason,due_on,assigned_to", "status": "eq.open",
                    "order": "due_on.asc.nullslast,id",
                }),
                ("photos", {
                    "select": "id,asset_id,captured_at,trust_score,trust_reasons", "review_status": "eq.pending",
                    "or": f'(trust_score.lt.{GOOD_SCORE},trust_reasons.cs.{{"Captured time is in the future"}})',
                    "order": "trust_score,id",
                }),
            ])
        self.assets = {a["id"]: a for a in assets}
        # A road is one asset. Its segments are not counted, but their condition, inspections and works are its own.
        self.whole = [a for a in assets if a["parent_id"] is None]
        road_of = include_segments(self.whole, [a for a in assets if a["parent_id"] is not None])
        # Rows of an asset that is no longer active are left out everywhere.
        self.inspections, self.works, self.tasks, self.photos = (
            [r for r in rows if r["asset_id"] in self.assets] for rows in (inspections, works, tasks, photos)
        )
        self.last_seen: dict[str, date] = {}
        for i in self.inspections:  # newest first
            self.last_seen.setdefault(i["asset_id"], _day(i["captured_at"]))
        self.last_visit: dict[str, date] = {}  # the same, where a visit to a segment counts for its road
        for i in self.inspections:
            self.last_visit.setdefault(road_of.get(i["asset_id"], i["asset_id"]), _day(i["captured_at"]))

    def item(self, row_id: str, asset_id: str, detail: str) -> ListItem:
        """A segment keeps its own name, which says where on the road it is, but it opens the road."""
        asset = self.assets[asset_id]
        opens = self.assets.get(asset["parent_id"], asset)
        return ListItem(
            id=row_id, asset_id=opens["code"], asset_name=asset["name"], condition=asset["condition"], detail=detail,
        )

    def _seen(self, asset_id: str) -> str:
        seen = self.last_visit.get(asset_id)
        return f"Last inspected {_show(seen)}" if seen else "No inspection yet"

    def with_condition(self, *levels: str) -> list[ListItem]:
        found = [a for a in self.whole if a["condition"] in levels]
        found.sort(key=lambda a: a["condition"] != "critical")
        return [self.item(a["id"], a["id"], self._seen(a["id"])) for a in found]

    def open_works(self) -> list[ListItem]:
        return [
            self.item(w["id"], w["asset_id"], f"{w['title']}. {WORK_STATUS[w['status']]}")
            for w in self.works if w["status"] != "completed"
        ]

    def warranties(self) -> list[ListItem]:
        """An asset and the work that built it can carry the same warranty, which counts once."""
        ending: dict[tuple[str, str], str] = {}
        for w in self.works:
            if w["status"] == "completed" and w["warranty_end"]:
                ending.setdefault((w["warranty_end"], w["asset_id"]), w["title"])
        for a in self.assets.values():
            if a["warranty_end"]:
                ending.setdefault((a["warranty_end"], a["id"]), "Asset")
        last = self.today + timedelta(days=WARRANTY_DAYS)
        return [
            self.item(f"{asset_id}-{end}", asset_id, f"{what}: warranty ends {_show(date.fromisoformat(end))}")
            for (end, asset_id), what in sorted(ending.items())
            if self.today <= date.fromisoformat(end) <= last
        ]

    def overdue(self) -> list[ListItem]:
        """Routine inspections past their date. An asset never inspected counts from the day it was added."""
        late = []
        for a in self.assets.values():
            if not a["verified"] or not a["inspection_every_days"]:
                continue
            due = self.last_seen.get(a["id"], _day(a["created_at"])) + timedelta(days=a["inspection_every_days"])
            if due < self.today:
                late.append((due, a["id"]))
        return [self.item(i, i, f"Was due {_show(due)}. {self._seen(i)}") for due, i in sorted(late)]

    def open_tasks(self) -> list[ListItem]:
        """Field staff see their own tasks and the ones nobody has taken."""
        found = []
        for t in self.tasks:
            if self.user.role == "field" and t["assigned_to"] not in (None, self.user.id):
                continue
            due = date.fromisoformat(t["due_on"]) if t["due_on"] else None
            when = f". {'Was due' if due < self.today else 'Due'} {_show(due)}" if due else ""
            found.append(self.item(t["id"], t["asset_id"], f"{TASK_KIND[t['kind']]}: {t['reason']}{when}"))
        return found

    def doubtful_photos(self) -> list[ListItem]:
        return [
            self.item(p["id"], p["asset_id"], f"Score {p['trust_score']} of 100. {', '.join(p['trust_reasons'] or [])}")
            for p in self.photos
        ]

    def recent(self) -> list[ListItem]:
        return [
            self.item(i["id"], i["asset_id"], f"Found {i['condition']} on {_show(_day(i['captured_at']))}")
            for i in self.inspections[:5]
        ]

    def items(self, kind: ListKind) -> list[ListItem]:
        return {
            "need-repair": lambda: self.with_condition("poor", "critical"),
            "critical": lambda: self.with_condition("critical"),
            "open-works": self.open_works,
            "warranties": self.warranties,
            "overdue": self.overdue,
            "photos": self.doubtful_photos,
            "tasks": self.open_tasks,
        }[kind]()

    def by_type(self) -> list[TypeCounts]:
        found = Counter((a["type"], a["condition"] or "not_inspected") for a in self.whole)
        return [
            TypeCounts(type=kind, counts=ConditionCounts(**{c: found[kind, c] for c in ConditionCounts.model_fields}))
            for kind in get_args(AssetType)
        ]

    def expenditure(self) -> list[MonthAmount]:
        """Cost of completed works by the month they ended. Empty when nothing was completed."""
        first = self.today.year * 12 + self.today.month - 1 - (MONTHS - 1)
        months = {f"{m // 12}-{m % 12 + 1:02}": 0.0 for m in range(first, first + MONTHS)}
        for w in self.works:
            month = (w["end_date"] or "")[:7]
            if w["status"] == "completed" and w["cost"] and month in months:
                months[month] += float(w["cost"])
        if not any(months.values()):
            return []
        return [MonthAmount(month=m, amount=round(amount)) for m, amount in months.items()]

    def areas(self) -> list[AreaRow]:
        level = {"district": "block", "block": "name"}.get(self.user.role)
        if level is None:
            return []
        area_of = {a["code"]: a["panchayats"][level] for a in self.assets.values()}
        need, works, late = (
            Counter(area_of[i.asset_id] for i in self.items(kind)) for kind in ("need-repair", "open-works", "overdue")
        )
        return [
            AreaRow(name=name, assets=count, need_repair=need[name], open_works=works[name], overdue=late[name])
            for name, count in sorted(Counter(a["panchayats"][level] for a in self.whole).items())
        ]


def _today() -> date:
    return datetime.now(INDIA).date()


def get_list(db: Database, kind: ListKind) -> list[ListItem]:
    return Records(db, _today()).items(kind)


def get_summary(db: Database) -> DashboardSummary:
    officer = db.user.role != "field"
    with ThreadPoolExecutor() as pool:
        reading = pool.submit(Records, db, _today())
        requests = pool.submit(
            db.select_every, "repair_requests", select="id", status="eq.requested", order="id"
        ) if officer else None
        overlaps = pool.submit(db.call, "open_work_overlaps") if officer else None
        records = reading.result()
        counts = {
            "critical": len(records.items("critical")),
            "overdue": len(records.items("overdue")),
            "tasks": len(records.items("tasks")),
        }
        if officer:
            counts |= {
                "requests": len(requests.result()),
                "approval": sum(not a["verified"] for a in records.whole),
                "photos": len(records.items("photos")),
                "duplicates": len(overlaps.result()),
                "warranties": len(records.items("warranties")),
            }
    order = ["critical", "requests", "approval", "overdue", "tasks", "photos", "duplicates", "warranties"]
    return DashboardSummary(
        counts=Counts(
            assets=len(records.whole), need_repair=len(records.items("need-repair")),
            open_works=len(records.items("open-works")), warranties_ending=len(records.items("warranties")),
        ),
        by_type=records.by_type(),
        alerts=[Alert(kind=k, count=counts[k]) for k in order if counts.get(k)],
        recent=records.recent(),
        expenditure=records.expenditure() if officer else [],
        areas=records.areas(),
    )
