from app.core.schemas import ApiModel, Asset


class RankedRepair(ApiModel):
    rank: int
    asset: Asset
    estimate: int
    reasons: list[str]
