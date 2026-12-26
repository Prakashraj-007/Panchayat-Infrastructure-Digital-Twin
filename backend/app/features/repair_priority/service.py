from app.core.sample import sample_asset
from app.features.repair_priority.schemas import RankedRepair


def list_ranking() -> list[RankedRepair]:
    return [
        RankedRepair(rank=1, asset=sample_asset("KK-RJ-RD-01"), estimate=1_100_000,
                     reasons=["Example reason: poor condition overall", "Example reason: warranty ends soon"]),
    ]
