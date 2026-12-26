from datetime import date
from typing import Literal

from app.core.schemas import ApiModel, Asset, AssetType


class ProposedWork(ApiModel):
    title: str
    asset_type: AssetType
    panchayat: str
    starts_on: date
    cost: int


class OverlapWarning(ApiModel):
    id: str
    asset: Asset
    existing_work: str
    work_date: date
    distance_m: int
    strength: Literal["Strong match", "Possible match"]
    reasons: list[str]
