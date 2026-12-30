from app.core.schemas import ApiModel, AssetType, Condition


class AssetModel(ApiModel):
    asset_id: str
    name: str
    panchayat: str
    type: AssetType
    condition: Condition | None  # empty until the first inspection
    lng: float
    lat: float
    geometry: dict  # GeoJSON point, line or area
    rotation: float  # degrees clockwise from north
    specs: dict[str, str]  # recorded measurements, such as height and capacity
