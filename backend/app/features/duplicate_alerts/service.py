from app.core.errors import not_implemented
from app.core.sample import days, sample_asset
from app.features.duplicate_alerts.schemas import OverlapWarning, ProposedWork


def list_warnings() -> list[OverlapWarning]:
    return [
        OverlapWarning(id="DUP-1", asset=sample_asset("KK-RJ-RD-01"), existing_work="Example open repair",
                       work_date=days(-20), distance_m=0, strength="Strong match", reasons=["Same road"]),
    ]


def check_work(work: ProposedWork) -> list[OverlapWarning]:
    not_implemented("checking a proposed work for overlaps")
