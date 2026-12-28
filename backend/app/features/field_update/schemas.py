from app.core.schemas import ApiModel, Asset, AssetType, Condition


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
    asset_id: str
    condition: Condition
    notes: str
