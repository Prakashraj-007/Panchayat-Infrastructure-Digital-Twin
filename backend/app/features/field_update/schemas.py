from datetime import date, datetime
from typing import Literal
from uuid import UUID

from pydantic import Field

from app.core.schemas import ApiModel, AssetType, Condition, Saved

TaskKind = Literal["routine", "warranty", "rain"]
RainOutcome = Literal["flooded", "blocked", "damaged", "fine"]


class FieldAsset(ApiModel):
    id: str
    name: str
    type: AssetType
    condition: Condition | None  # empty until inspected


class NearbyAsset(ApiModel):
    asset: FieldAsset
    distance_m: int


class FieldTask(ApiModel):
    id: str
    asset_id: str
    asset_name: str
    asset_type: AssetType
    kind: TaskKind
    reason: str
    checklist: list[str]
    due_on: date | None


class RoadPart(ApiModel):
    id: str
    name: str
    condition: Condition | None
    line: list[tuple[float, float]] = Field(description="[lng, lat] points")


class UpdateForm(ApiModel):
    asset: FieldAsset
    checklist: list[str]
    parts: list[RoadPart]  # the 200 m segments of a split road, otherwise empty
    tasks: list[FieldTask]  # open tasks of the asset and its parts


class FieldUpdate(ApiModel):
    """`id` is made on the phone, so an update that is sent twice is saved once."""

    id: UUID
    asset_id: str = Field(min_length=1, max_length=100)
    condition: Condition
    checklist: dict[str, bool] = Field(default_factory=dict, max_length=50)
    notes: str = Field(default="", max_length=2000)
    captured_at: datetime


class SavedUpdate(Saved):
    inspection_id: str | None = None


class FinishedTask(ApiModel):
    inspection_id: UUID
    outcome: RainOutcome | None = None  # needed for a rain task


class NewRepairRequest(ApiModel):
    id: UUID
    inspection_id: UUID
    severity: Condition
    description: str = Field(min_length=1, max_length=1000, pattern=r"\S")
