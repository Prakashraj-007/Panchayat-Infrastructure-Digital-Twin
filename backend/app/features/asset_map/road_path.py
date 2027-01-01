"""Fits a marked road to the real one, with every bend, and finds its junctions.

It asks a public OSRM server that uses OpenStreetMap. Only the marked points are sent, never who sent them.
"""

import ssl

import httpx
from fastapi import HTTPException

from app.core.config import settings
from app.core.roads import distance_m, line_length_m
from app.features.asset_map.schemas import Junction, RoadPath

NEAR_M = 40  # a point further than this from any road is refused
END_M = 20  # a junction this close to an end of the road is the end
Point = tuple[float, float]

_client = httpx.Client(
    timeout=12, verify=ssl.create_default_context(), headers={"User-Agent": "asset-map/1.0"},
)


def _ask(way: str, points: list[Point]) -> dict | None:
    """The route along the roads, or None when there is no such road."""
    where = ";".join(f"{lng:.6f},{lat:.6f}" for lng, lat in points)
    try:
        response = _client.get(
            f"{settings.road_path_url.rstrip('/')}/routed-{way}/route/v1/driving/{where}",
            params={
                "overview": "full", "geometries": "geojson", "steps": "true",
                "radiuses": ";".join([str(NEAR_M)] * len(points)),
            },
        )
        answer = response.json()
    except (httpx.HTTPError, ValueError) as error:
        raise HTTPException(503, "The road shape could not be loaded. Try again in a minute.") from error
    if answer.get("code") == "Ok":
        return answer["routes"][0]
    if answer.get("code") in ("NoSegment", "NoRoute"):
        return None
    raise HTTPException(503, "The road shape could not be loaded. Try again in a minute.")


def _without_side_trips(line: list[Point]) -> list[Point]:
    """A point tapped slightly off the road can add a trip into a side lane and back. This removes it."""
    clean: list[Point] = []
    for point in line:
        if clean and clean[-1] == point:
            continue
        if len(clean) > 1 and clean[-2] == point:
            clean.pop()
        else:
            clean.append(point)
    return clean


def _path(route: dict) -> RoadPath:
    line = _without_side_trips([(p[0], p[1]) for p in route["geometry"]["coordinates"]])
    if len(line) < 2:
        raise HTTPException(400, "These points are at the same place on the road. Mark the other end.")
    ways: dict[Point, int] = {}
    for leg in route["legs"]:
        for step in leg["steps"]:
            for crossing in step["intersections"]:
                if len(crossing["bearings"]) > 2:
                    ways[tuple(crossing["location"])] = len(crossing["bearings"])
    total, walked, junctions = line_length_m(line), 0.0, []
    for index in range(1, len(line) - 1):
        walked += distance_m(line[index - 1], line[index])
        if line[index] in ways and END_M <= walked <= total - END_M:
            junctions.append(Junction(index=index, at_m=round(walked), ways=ways[line[index]]))
    return RoadPath(line=line, length_m=round(total), junctions=junctions)


def fit_road(points: list[Point]) -> RoadPath:
    """Main roads are preferred. Paths and one-way streets are tried when that fails or goes a long way round."""
    driving = _ask("car", points)
    if driving is None or driving["distance"] > 1.6 * line_length_m(points):
        walking = _ask("foot", points)
        if walking and (driving is None or walking["distance"] < 0.8 * driving["distance"]):
            return _path(walking)
    if driving is None:
        raise HTTPException(404, "There is no road on the map at one of these points.")
    return _path(driving)
