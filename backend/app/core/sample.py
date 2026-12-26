"""Two sample assets that show the shape of real answers. All values are invented."""

from datetime import date, timedelta

from app.core.errors import not_found
from app.core.schemas import Asset


def days(count: int) -> date:
    return date.today() + timedelta(days=count)


def sample_assets() -> list[Asset]:
    place = {"block": "Rajakkamangalam", "panchayat": "Rajakkamangalam"}
    return [
        Asset(
            id="KK-RJ-RD-01", name="Rajakkamangalam main link road", type="road", condition="poor",
            **place, lng=77.36906, lat=8.13548, built_on=days(-1069), last_inspected_on=days(-34),
            warranty_ends_on=days(26), contractor="Sample Contractor A", cost=4_200_000,
            specs={"Length": "1.8 km", "Width": "3.75 m", "Surface": "Bituminous"},
        ),
        Asset(
            id="KK-RJ-OT-01", name="Rajakkamangalam east overhead tank", type="tank", condition="fair",
            **place, lng=77.3702, lat=8.1352, built_on=days(-2900), last_inspected_on=days(-61),
            warranty_ends_on=None, contractor="Sample Contractor B", cost=2_850_000,
            specs={"Capacity": "60,000 litres", "Height": "12 m", "Material": "Reinforced concrete"},
        ),
    ]


def sample_asset(asset_id: str) -> Asset:
    for asset in sample_assets():
        if asset.id == asset_id:
            return asset
    not_found(f"asset {asset_id} (the backend only has two example assets)")
