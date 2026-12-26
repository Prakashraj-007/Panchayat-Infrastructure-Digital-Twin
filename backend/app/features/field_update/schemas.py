from app.core.schemas import ApiModel, Asset, Condition


class NearbyAsset(ApiModel):
    asset: Asset
    distance_m: int


class UpdateForm(ApiModel):
    asset: Asset
    checklist: list[str]


class FieldUpdate(ApiModel):
    asset_id: str
    condition: Condition
    notes: str
