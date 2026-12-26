from app.core.errors import not_found, not_implemented
from app.core.sample import days, sample_asset
from app.core.schemas import Saved
from app.features.warranty_watch.schemas import NoticeDraft, Warranty


def list_warranties() -> list[Warranty]:
    road = sample_asset("KK-RJ-RD-01")
    return [
        Warranty(asset_id=road.id, asset_name=road.name, panchayat=road.panchayat, contractor=road.contractor,
                 condition=road.condition, ends_on=days(26), inspect_by=days(19)),
    ]


def get_notice(asset_id: str) -> NoticeDraft:
    for warranty in list_warranties():
        if warranty.asset_id == asset_id:
            return NoticeDraft(asset_id=asset_id, asset_name=warranty.asset_name,
                               subject=f"Defects to be corrected under warranty: {warranty.asset_name}",
                               body="Example draft from the backend. An officer must check it before use.")
    not_found(f"warranty for asset {asset_id}")


def plan_inspection(asset_id: str) -> Saved:
    not_implemented("planning a warranty inspection")
