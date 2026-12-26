from app.core.schemas import ApiModel, AssetType


class Counts(ApiModel):
    assets: int
    need_repair: int
    open_works: int
    warranties_ending: int


class ConditionCounts(ApiModel):
    good: int = 0
    fair: int = 0
    poor: int = 0
    critical: int = 0


class TypeCounts(ApiModel):
    type: AssetType
    counts: ConditionCounts


class Alert(ApiModel):
    id: str
    title: str
    detail: str
    path: str


class MonthAmount(ApiModel):
    month: str
    amount: int


class AreaRow(ApiModel):
    name: str
    assets: int
    need_repair: int
    open_works: int


class DashboardSummary(ApiModel):
    counts: Counts
    by_type: list[TypeCounts]
    alerts: list[Alert]
    expenditure: list[MonthAmount]
    areas: list[AreaRow]
