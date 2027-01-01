"""Real road segments read from and saved to the database (`assets.parent_id`)."""

import re
from datetime import date, datetime, timedelta, timezone

from fastapi import HTTPException

from app.core.auth import officers_only
from app.core.database import Database
from app.core.errors import not_found
from app.core.roads import line_length_m, line_points, save_segments
from app.features.road_segments.schemas import RoadSegment, SegmentedRoad, SegmentHistoryItem, SplitResult

INDIA = timezone(timedelta(hours=5, minutes=30))


def _day(timestamp: str) -> date:
    return datetime.fromisoformat(timestamp).astimezone(INDIA).date()


def _metres(specs: dict, *names: str) -> int | None:
    """The distance written as "200 m". The first version saved a plain number under another name."""
    for name in names:
        found = re.match(r"\s*(\d+)", str(specs.get(name, "")))
        if found:
            return int(found.group(1))
    return None


def _start(row: dict) -> int | None:
    return _metres(row["specs"] or {}, "From", "fromM")


def _segment_order(row: dict) -> tuple[int, int, str]:
    return (_start(row) or 0, len(row["code"]), row["code"])


def _segment_history(inspections: list[dict], works: list[dict]) -> tuple[str, list[SegmentHistoryItem]]:
    """What was found last, and everything recorded for one segment, newest first."""
    items = [
        SegmentHistoryItem(
            kind="inspection", date=_day(i["captured_at"]), title=f"Inspection ({i['condition']})",
            detail=(i["notes"] or "").strip() or "No notes recorded",
        )
        for i in inspections
    ]
    for w in works:
        when = w["end_date"] or w["start_date"]
        cost = f" • ₹{round(w['cost']):,}" if w["cost"] is not None else ""
        items.append(SegmentHistoryItem(
            kind="work", date=date.fromisoformat(when) if when else None, title=w["title"],
            detail=f"{w['status'].replace('_', ' ').capitalize()}{cost}",
        ))
    items.sort(key=lambda item: item.date or date.min, reverse=True)
    if not inspections:
        return "No inspections yet", items
    latest = inspections[0]
    return (latest["notes"] or "").strip() or f"Latest inspection: {latest['condition']}", items


def _by_asset(rows: list[dict]) -> dict[str, list[dict]]:
    found: dict[str, list[dict]] = {}
    for row in rows:
        found.setdefault(row["asset_id"], []).append(row)
    return found


def list_roads(db: Database) -> list[SegmentedRoad]:
    roads_and_segments, panchayats, inspections, works = db.select_every_all(
        ("assets_geo", {"select": "id,code,name,parent_id,panchayat_id,condition,specs,geojson", "type": "eq.road", "active": "is.true", "order": "code"}),
        ("panchayats", {"select": "id,name", "order": "id"}),
        ("inspections", {
            "select": "asset_id,condition,notes,captured_at", "future_dated": "is.false", "order": "captured_at.desc,id",
        }),
        ("works", {
            "select": "asset_id,title,status,cost,start_date,end_date", "status": "neq.cancelled", "order": "id",
        }),
    )
    inspections_of, works_of = _by_asset(inspections), _by_asset(works)
    panchayat_name = {p["id"]: p["name"] for p in panchayats}
    main_roads = [r for r in roads_and_segments if r["parent_id"] is None]
    by_parent: dict[str, list[dict]] = {}
    for row in roads_and_segments:
        if row["parent_id"] is not None:
            by_parent.setdefault(row["parent_id"], []).append(row)

    result: list[SegmentedRoad] = []
    for road in main_roads:
        road_line = line_points(road.get("geojson"))
        children = sorted(by_parent.get(road["id"], []), key=_segment_order)
        segments: list[RoadSegment] = []
        cursor = 0
        for child in children:
            seg_line = line_points(child.get("geojson"))
            from_m, to_m = _start(child), _metres(child["specs"] or {}, "To", "toM")
            from_m = cursor if from_m is None else from_m
            to_m = from_m + round(line_length_m(seg_line)) if to_m is None else to_m
            cursor = to_m
            finding, history = _segment_history(inspections_of.get(child["id"], []), works_of.get(child["id"], []))
            segments.append(RoadSegment(
                id=child["code"],
                from_m=from_m,
                to_m=to_m,
                condition=child["condition"],
                finding=finding,
                line=seg_line,
                history=history,
            ))
        result.append(SegmentedRoad(
            asset_id=road["code"],
            name=road["name"],
            panchayat=panchayat_name.get(road["panchayat_id"], ""),
            length_m=round(line_length_m(road_line)) if road_line else cursor,
            line=road_line,
            segments=segments,
        ))
    return result


def split_road(db: Database, asset_id: str) -> SplitResult:
    """For roads saved before they were split by themselves. Every segment is saved or none."""
    officers_only(db.user, "split a road")
    rows = db.select("assets_geo", select="*", code=f"eq.{asset_id}", type="eq.road", active="is.true")
    if not rows:
        not_found(f"road {asset_id}")
    road = rows[0]
    if road["parent_id"] is not None:
        raise HTTPException(400, "This is already a segment of a road.")
    if not road["verified"]:
        raise HTTPException(400, "Approve this road on the asset map. It is then split by itself.")
    road_line = line_points(road["geojson"])
    if not road_line:
        raise HTTPException(400, "This road is not drawn as a line, so it cannot be split.")
    created, total = save_segments(db, road)
    if total == 0:
        raise HTTPException(400, f"This road is only {round(line_length_m(road_line))} m long, so it does not need to be split.")
    return SplitResult(created=created, total=total)
