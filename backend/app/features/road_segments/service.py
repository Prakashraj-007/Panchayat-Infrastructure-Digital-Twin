"""Real road segments read from and saved to the database (`assets.parent_id`)."""

import math
from datetime import date, datetime, timedelta, timezone

from fastapi import HTTPException

from app.core.database import Database
from app.core.errors import not_found
from app.features.road_segments.schemas import RoadSegment, SegmentedRoad, SegmentHistoryItem, SplitResult

SEGMENT_METRES = 200
EARTH_RADIUS_M = 6_371_008.8
MIN_TAIL_M = 1.0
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
    """Split a LineString every `size_m` metres. The last segment may be shorter."""
    if len(line) < 2:
        raise HTTPException(400, "This road needs at least two points to split.")
    total = _line_length_m(line)
    if total < MIN_TAIL_M:
        raise HTTPException(400, "This road is too short to split.")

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


def _segment_order(row: dict) -> tuple[int, str]:
    specs = row.get("specs") or {}
    from_m = specs.get("fromM")
    if isinstance(from_m, (int, float)):
        return (round(from_m), row["code"])
    return (0, row["code"])


def _segment_history(
    asset_uuid: str,
    inspections: list[dict],
    works: list[dict],
) -> tuple[str, list[SegmentHistoryItem]]:
    items: list[SegmentHistoryItem] = []
    seg_inspections = [i for i in inspections if i["asset_id"] == asset_uuid]
    for insp in seg_inspections:
        note = (insp.get("notes") or "").strip()
        items.append(SegmentHistoryItem(
            kind="inspection",
            date=_day(insp["captured_at"]),
            title=f"Inspection ({insp['condition']})",
            detail=note or "No notes recorded",
        ))
    for w in works:
        if w["asset_id"] != asset_uuid or w["status"] == "cancelled":
            continue
        when = w.get("end_date") or w.get("start_date")
        status_text = w["status"].replace("_", " ").capitalize()
        cost_text = f" • ₹{round(w['cost']):,}" if w.get("cost") is not None else ""
        items.append(SegmentHistoryItem(
            kind="work",
            date=date.fromisoformat(when) if when else None,
            title=w["title"],
            detail=f"{status_text}{cost_text}",
        ))
    items.sort(key=lambda item: item.date or date.min, reverse=True)
    if seg_inspections:
        latest = seg_inspections[0]
        finding = (latest.get("notes") or "").strip() or f"Latest inspection: {latest['condition']}"
    else:
        finding = "No inspections yet"
    return finding, items


def list_roads(db: Database) -> list[SegmentedRoad]:
    roads_and_segments, panchayats, inspections, works = db.select_all(
        ("assets_geo", {"select": "*", "type": "eq.road", "active": "is.true", "order": "code"}),
        ("panchayats", {"select": "id,name"}),
        ("inspections", {"select": "asset_id,condition,notes,captured_at", "order": "captured_at.desc"}),
        ("works", {"select": "asset_id,title,status,cost,start_date,end_date"}),
    )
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
            specs = child.get("specs") or {}
            seg_length = round(_line_length_m(seg_line)) if seg_line else 0
            from_m = round(specs["fromM"]) if isinstance(specs.get("fromM"), (int, float)) else cursor
            to_m = round(specs["toM"]) if isinstance(specs.get("toM"), (int, float)) else from_m + seg_length
            cursor = to_m
            finding, history = _segment_history(child["id"], inspections, works)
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


def split_road(db: Database, asset_id: str) -> SplitResult:
    rows = db.select(
        "assets_geo",
        select="*",
        code=f"eq.{asset_id}",
        type="eq.road",
        active="is.true",
        parent_id="is.null",
    )
    if not rows:
        not_found(f"road {asset_id}")
    road = rows[0]

    existing = db.select("assets", select="id", parent_id=f"eq.{road['id']}", active="is.true")
    if existing:
        return SplitResult(created=0, total=len(existing))

    road_line = _line_points(road.get("geojson"))
    if not road_line:
        raise HTTPException(400, "This road is not drawn as a line, so it cannot be split.")

    parts = split_line_200m(road_line, SEGMENT_METRES)
    for index, (from_m, to_m, coords) in enumerate(parts, start=1):
        db.insert("assets", {
            "code": f"{road['code']}-S{index}",
            "type": "road",
            "name": f"{road['name']} ({from_m}–{to_m} m)",
            "panchayat_id": road["panchayat_id"],
            "parent_id": road["id"],
            "owner_department": road["owner_department"],
            "geometry": {"type": "LineString", "coordinates": [list(pt) for pt in coords]},
            "verified": False,
            "specs": {"fromM": from_m, "toM": to_m, "segmentIndex": index},
        })
    return SplitResult(created=len(parts), total=len(parts))
