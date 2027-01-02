from datetime import date, datetime
from typing import Literal
from uuid import UUID

from pydantic import Field

from app.core.schemas import ApiModel, Asset, AssetType, Condition, Saved


class NearbyAssetSummary(ApiModel):
    """Fields returned by the nearby_assets database function."""

    id: str
    name: str
    type: AssetType
    condition: Condition | None


class NearbyAsset(ApiModel):
    asset: NearbyAssetSummary
    distance_m: int


class UpdateForm(ApiModel):
    asset: Asset
    checklist: list[str]


class FieldUpdate(ApiModel):
    id: UUID | None = None
    asset_id: str = Field(min_length=1, max_length=100)
    condition: Condition
    checklist: dict[str, bool] = Field(default_factory=dict)
    notes: str = Field(default="", max_length=2000)
    captured_at: datetime | None = None


class SavedUpdate(Saved):
    inspection_id: str | None = None


class NewRepairRequest(ApiModel):
    id: UUID | None = None
    inspection_id: UUID
    severity: Condition
    description: str = Field(min_length=1, max_length=1000, pattern=r"\S")


class FieldTask(ApiModel):
    id: str
    asset_id: str
    asset_name: str
    asset_type: AssetType
    kind: Literal["warranty", "rain", "routine"]
    reason: str
    due_on: date | None
    overdue: bool


class CompleteTask(ApiModel):
    inspection_id: UUID
    outcome: Literal["flooded", "blocked", "damaged", "fine"] | None = None


class RoutineTasksResult(ApiModel):
    created: int
    skipped: int
