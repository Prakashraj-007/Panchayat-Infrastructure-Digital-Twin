from pydantic import Field

from app.core.schemas import ApiModel, Condition


class RoadSegment(ApiModel):
    id: str
    from_m: int = Field(description="Distance from the start of the road, in metres")
    to_m: int
    condition: Condition
    finding: str
    line: list[tuple[float, float]] = Field(description="[lng, lat] points")


class SegmentedRoad(ApiModel):
    asset_id: str
    name: str
    panchayat: str
    segments: list[RoadSegment]
