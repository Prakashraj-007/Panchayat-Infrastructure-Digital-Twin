"""Roads are one asset each. Their 200 m segments are child rows (`assets.parent_id`).

A segment only records where on the road something was found. Lists, maps and passports show the road.
"""

import math

from fastapi import HTTPException

from app.core.database import Database

SEGMENT_METRES = 200
EARTH_RADIUS_M = 6_371_008.8
MIN_TAIL_M = 20.0  # a shorter end joins the segment before it
CONDITIONS = ("good", "fair", "poor", "critical")
# Every segment's road and condition, to go with a query that reads only whole assets.
SEGMENTS = ("assets", {
    "select": "id,parent_id,condition", "parent_id": "not.is.null", "active": "is.true", "order": "id",
})


def distance_m(a: tuple[float, float], b: tuple[float, float]) -> float:
    lng1, lat1 = math.radians(a[0]), math.radians(a[1])
    lng2, lat2 = math.radians(b[0]), math.radians(b[1])
    dlat = lat2 - lat1
    dlng = lng2 - lng1
    h = math.sin(dlat / 2) ** 2 + math.cos(lat1) * math.cos(lat2) * math.sin(dlng / 2) ** 2
    return 2 * EARTH_RADIUS_M * math.asin(min(1.0, math.sqrt(h)))


def line_points(geojson: dict | None) -> list[tuple[float, float]]:
    if not geojson or geojson.get("type") != "LineString":
        return []
    return [(float(p[0]), float(p[1])) for p in geojson.get("coordinates", []) if len(p) >= 2]


def line_length_m(line: list[tuple[float, float]]) -> float:
    return sum(distance_m(line[i - 1], line[i]) for i in range(1, len(line)))


def split_line_200m(line: list[tuple[float, float]], size_m: float = SEGMENT_METRES) -> list[tuple[int, int, list[tuple[float, float]]]]:
    """Split a line every `size_m` metres. The last may be shorter, or up to 20 m longer.

    A road that is too short to split gives an empty list.
    """
    total = line_length_m(line)
    if total <= size_m + MIN_TAIL_M:
        return []

    parts: list[list[tuple[float, float]]] = [[line[0]]]
    cut_marks: list[float] = [0.0]
    walked = 0.0
    next_cut = size_m

    for i in range(1, len(line)):
        a, b = line[i - 1], line[i]
        step = distance_m(a, b)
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


def line_text(points: list[tuple[float, float]]) -> str:
    """A line in the form PostGIS reads."""
    return "SRID=4326;LINESTRING(" + ", ".join(f"{lng:.7f} {lat:.7f}" for lng, lat in points) + ")"


def segment_rows(road: dict, line: list[tuple[float, float]]) -> list[dict]:
    """The rows to save for one road. Empty when the road is too short to split."""
    return [
        {
            "code": f"{road['code']}-S{number}",
            "type": "road",
            "name": f"{road['name']} ({from_m} to {to_m} m)",
            "panchayat_id": road["panchayat_id"],
            "parent_id": road["id"],
            "geometry": line_text(points),
            "verified": True,
            "specs": {"From": f"{from_m} m", "To": f"{to_m} m"},
        }
        for number, (from_m, to_m, points) in enumerate(split_line_200m(line), start=1)
    ]


def save_segments(db: Database, road: dict) -> tuple[int, int]:
    """Split a saved road once. Returns how many segments were added, and how many it has.

    `road` is a row of `assets_geo`. All segments are saved or none, so a road is never left half split.
    """
    def count() -> int:
        return len(db.select("assets", select="id", parent_id=f"eq.{road['id']}", active="is.true"))

    if existing := count():
        return 0, existing
    rows = [
        row | {"owner_department": road["owner_department"], "low_lying": road["low_lying"]}
        for row in segment_rows(road, line_points(road["geojson"]))
    ]
    if not rows:
        return 0, 0
    try:
        db.insert("assets", rows)
    except HTTPException:
        # Someone else may have split it at the same moment. The codes are unique, so it is split once.
        if existing := count():
            return 0, existing
        raise
    return len(rows), len(rows)


def include_segments(assets: list[dict], segments: list[dict]) -> dict[str, str]:
    """Give each road the worst condition found on it or on any of its segments, in place.

    So a road with one critical segment never looks good. Returns the road's id for each segment's id.
    """
    found: dict[str, list[str]] = {}
    for s in segments:
        if s["condition"]:
            found.setdefault(s["parent_id"], []).append(s["condition"])
    for a in assets:
        if a["id"] in found:
            a["condition"] = max([*found[a["id"]], a["condition"] or "good"], key=CONDITIONS.index)
    return {s["id"]: s["parent_id"] for s in segments}
