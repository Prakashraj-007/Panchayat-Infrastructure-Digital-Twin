from app.core.errors import not_implemented
from app.core.sample import days, sample_asset, sample_assets
from app.core.schemas import Asset, Saved
from app.features.asset_passport.schemas import Inspection, NewRepair, OldRecord, OldRecordLink, Passport, Work


def list_assets() -> list[Asset]:
    return sample_assets()


def get_passport(asset_id: str) -> Passport:
    asset = sample_asset(asset_id)
    return Passport(
        asset=asset,
        inspections=[
            Inspection(id="INS-1", asset_id=asset.id, date=asset.last_inspected_on, inspector="Sample field staff",
                       condition=asset.condition, notes="Example inspection from the backend."),
        ],
        works=[
            Work(id="WRK-1", asset_id=asset.id, title="Example open repair", kind="repair", status="open",
                 started_on=days(-20), completed_on=None, cost=140_000, contractor=asset.contractor,
                 scheme="Sample maintenance fund"),
        ],
        old_records=[
            OldRecord(id="OLD-1", title="Measurement book extract", source="Scanned file", date=asset.built_on, linked=False),
        ],
    )


def add_repair(asset_id: str, repair: NewRepair) -> Saved:
    not_implemented("adding a repair")


def close_repair(work_id: str) -> Saved:
    not_implemented("closing a repair")


def link_old_record(asset_id: str, link: OldRecordLink) -> Saved:
    not_implemented("linking an old record")
