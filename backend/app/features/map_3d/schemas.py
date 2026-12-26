from typing import Literal

from app.core.schemas import ApiModel, Condition


class AssetModel(ApiModel):
    asset_id: str
    name: str
    panchayat: str
    type: Literal["tank", "building", "pond", "streetlight"]
    condition: Condition
    lng: float
    lat: float
    rotation: float
