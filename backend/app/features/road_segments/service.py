"""Real road segments read from and saved to the database (`assets.parent_id`)."""

import math
import re
from datetime import date, datetime, timedelta, timezone

from fastapi import HTTPException

from app.core.auth import officers_only
from app.core.database import Database
from app.core.errors import not_found
from app.features.road_segments.schemas import RoadSegment, SegmentedRoad, SegmentHistoryItem, SplitResult

SEGMENT_METRES = 200
EARTH_RADIUS_M = 6_371_008.8
MIN_TAIL_M = 20.0  # a shorter end joins the segment before it
INDIA = timezone(timedelta(hours=5, minutes=30))


def _day(timestamp: str) -> date:
    return datetime.fromisoformat(timestamp).astimezone(INDIA).date()


def _haversine_m(a: tuple[float, float], b: tuple[float, float]) -> float:
    lng1, lat1 = math.radians(a[0]), math.radians(a[1])
    lng2, lat2 = math.radians(b[0]), math.radians(b[1])
    dlat = lat2 - lat1
    dlng = lng2 - lng1
    h = math.sin(dlat / 2) ** 2 + math.cos(lat1) * math.cos(lat2) * math.sin(dlng / 2) ** 2
    return 2 * EARTH_RADIUS_M * math.asin(min(1.0, math.sqrt(h)))


def _line_points(geojson: dict | None) -> list[tuple[float, float]]:
    if not geojson or geojson.get("type") != "LineString":
        return []
    return [(float(p[0]), float(p[1])) for p in geojson.get("coordinates", []) if len(p) >= 2]


def _line_length_m(line: list[tuple[float, float]]) -> float:
    return sum(_haversine_m(line[i - 1], line[i]) for i in range(1, len(line)))


def split_line_200m(line: list[tuple[float, float]], size_m: float = SEGMENT_METRES) -> list[tuple[int, int, list[tuple[float, float]]]]:
    """Split a LineString every `size_m` metres. The last may be shorter, or up to 20 m longer."""
    if len(line) < 2:
        raise HTTPException(400, "This road needs at least two points to split.")
    total = _line_length_m(line)
    if total <= size_m + MIN_TAIL_M:
        raise HTTPException(400, f"This road is only {round(total)} m long, so it does not need to be split.")

    parts: list[list[tuple[float, float]]] = [[line[0]]]
    cut_marks: list[float] = [0.0]
    walked = 0.0
    next_cut = size_m

    for i in range(1, len(line)):
        a, b = line[i - 1], line[i]
        step = _haversine_m(a, b)
        if step <= 0:
            continue
        while next_cut < total - MIN_TAIL_M and walked + step >= next_cut:
            t = (next_cut - walked) / step
            cut = (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)
            if parts[-1][-1] != cut:
                parts[-1].append(cut)
            parts.append([cut])
            cut_marks.append(next_cut)
            next_cut += size_m
        if parts[-1][-1] != b:
            parts[-1].append(b)
        walked += step

    cut_marks.append(total)
    return [
        (round(cut_marks[idx]), round(cut_marks[idx + 1]), pts)
        for idx, pts in enumerate(parts)
        if len(pts) >= 2
    ]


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
        road_line = _line_points(road.get("geojson"))
        children = sorted(by_parent.get(road["id"], []), key=_segment_order)
        segments: list[RoadSegment] = []
        cursor = 0
        for child in children:
            seg_line = _line_points(child.get("geojson"))
            from_m, to_m = _start(child), _metres(child["specs"] or {}, "To", "toM")
            from_m = cursor if from_m is None else from_m
            to_m = from_m + round(_line_length_m(seg_line)) if to_m is None else to_m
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
            length_m=round(_line_length_m(road_line)) if road_line else cursor,
            line=road_line,
            segments=segments,
        ))
    return result


def _count_segments(db: Database, road: dict) -> int:
    return len(db.select("assets", select="id", parent_id=f"eq.{road['id']}", active="is.true"))


def split_road(db: Database, asset_id: str) -> SplitResult:
    """Every segment is saved or none, so a road is never left half split."""
    officers_only(db.user, "split a road")
    rows = db.select("assets_geo", select="*", code=f"eq.{asset_id}", type="eq.road", active="is.true")
    if not rows:
        not_found(f"road {asset_id}")
    road = rows[0]
    if road["parent_id"] is not None:
        raise HTTPException(400, "This is already a segment of a road.")
    if not road["verified"]:
        raise HTTPException(400, "Approve this road on the asset map before you split it.")
    if existing := _count_segments(db, road):
        return SplitResult(created=0, total=existing)
    road_line = _line_points(road["geojson"])
    if not road_line:
        raise HTTPException(400, "This road is not drawn as a line, so it cannot be split.")

    segments = [
        {
            "code": f"{road['code']}-S{number}",
            "type": "road",
            "name": f"{road['name']} ({from_m} to {to_m} m)",
            "panchayat_id": road["panchayat_id"],
            "parent_id": road["id"],
            "owner_department": road["owner_department"],
            "geometry": "SRID=4326;LINESTRING(" + ", ".join(f"{lng:.7f} {lat:.7f}" for lng, lat in points) + ")",
            "low_lying": road["low_lying"],
            "verified": True,
            "specs": {"From": f"{from_m} m", "To": f"{to_m} m"},
        }
        for number, (from_m, to_m, points) in enumerate(split_line_200m(road_line), start=1)
    ]
    try:
        db.insert("assets", segments)
    except HTTPException:
        # Someone else may have split it at the same moment. The codes are unique, so it is split once.
        if existing := _count_segments(db, road):
            return SplitResult(created=0, total=existing)
        raise
    return SplitResult(created=len(segments), total=len(segments))
