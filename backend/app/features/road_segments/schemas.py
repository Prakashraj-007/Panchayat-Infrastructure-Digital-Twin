from datetime import date
from typing import Literal

from pydantic import Field

from app.core.schemas import ApiModel, Condition


class SegmentHistoryItem(ApiModel):
    kind: Literal["inspection", "work"]
    date: date | None
    title: str
    detail: str


class RoadSegment(ApiModel):
    id: str
    from_m: int = Field(description="Distance from the start of the road, in metres")
    to_m: int
    condition: Condition | None
    finding: str
    line: list[tuple[float, float]] = Field(description="[lng, lat] points")
    history: list[SegmentHistoryItem] = Field(default_factory=list)


class SegmentedRoad(ApiModel):
    asset_id: str
    name: str
    panchayat: str
    length_m: int
    line: list[tuple[float, float]] = Field(default_factory=list, description="Main road [lng, lat] points")
    segments: list[RoadSegment]


class SplitResult(ApiModel):
    created: int
    total: int
