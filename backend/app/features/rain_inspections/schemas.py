from app.core.schemas import ApiModel, Asset


class RainInspection(ApiModel):
    asset: Asset
    reason: str
    checklist: list[str]


class RainPlan(ApiModel):
    rainfall_mm: int
    hours: int
    inspections: list[RainInspection]


class FinishedInspection(ApiModel):
    asset_id: str
