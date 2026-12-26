from datetime import date

from pydantic import Field

from app.core.overlaps import Overlap
from app.core.schemas import ApiModel, AssetType, WorkKind


class AssetChoice(ApiModel):
    id: str
    name: str
    type: AssetType


class ProposedWork(ApiModel):
    asset_id: str
    title: str = Field(min_length=1, max_length=200)
    kind: WorkKind
    starts_on: date
    cost: int = Field(ge=0, lt=10_000_000_000)
    reason: str = Field(default="", max_length=1000)  # needed only when the check finds something


class OpenWorkWarning(ApiModel):
    """An open work and the earlier work it may repeat."""

    id: str
    work_title: str
    work_asset_id: str
    reason: str | None
    overlap: Overlap
