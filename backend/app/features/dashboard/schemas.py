from typing import Literal

from app.core.schemas import ApiModel, AssetType, Condition

# Each number on the dashboard opens the list with the same name, so the two always match.
ListKind = Literal["need-repair", "critical", "open-works", "warranties", "overdue", "photos", "tasks"]
AlertKind = Literal[
    "critical", "requests", "approval", "overdue", "tasks", "photos", "duplicates", "warranties"
]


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
    not_inspected: int = 0


class TypeCounts(ApiModel):
    type: AssetType
    counts: ConditionCounts


class Alert(ApiModel):
    kind: AlertKind
    count: int


class MonthAmount(ApiModel):
    month: str  # "2026-12"
    amount: int


class AreaRow(ApiModel):
    name: str
    assets: int
    need_repair: int
    open_works: int
    overdue: int


class ListItem(ApiModel):
    id: str
    asset_id: str
    asset_name: str
    condition: Condition | None
    detail: str


class DashboardSummary(ApiModel):
    counts: Counts
    by_type: list[TypeCounts]
    alerts: list[Alert]
    recent: list[ListItem]
    expenditure: list[MonthAmount]
    areas: list[AreaRow]
