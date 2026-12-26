from datetime import date

from app.core.schemas import Role
from app.features.dashboard.schemas import (
    Alert, AreaRow, ConditionCounts, Counts, DashboardSummary, MonthAmount, TypeCounts,
)


def get_summary(role: Role) -> DashboardSummary:
    """Example numbers for the two sample assets. Later: count real rows for the user's area."""
    area_names = {"district": "Rajakkamangalam", "block": "Rajakkamangalam"}
    return DashboardSummary(
        counts=Counts(assets=2, need_repair=1, open_works=1, warranties_ending=1),
        by_type=[
            TypeCounts(type="road", counts=ConditionCounts(poor=1)),
            TypeCounts(type="tank", counts=ConditionCounts(fair=1)),
        ],
        alerts=[Alert(id="A-1", title="Warranty ends in 26 days", detail="Rajakkamangalam main link road", path="/assets/KK-RJ-RD-01")],
        expenditure=[] if role == "field" else [MonthAmount(month=date.today().strftime("%b"), amount=140_000)],
        areas=[AreaRow(name=area_names[role], assets=2, need_repair=1, open_works=1)] if role in area_names else [],
    )
