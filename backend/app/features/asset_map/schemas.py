from app.core.schemas import ApiModel, AssetType, Condition


class NewAsset(ApiModel):
    name: str
    type: AssetType
    condition: Condition
    panchayat: str
    lng: float
    lat: float
