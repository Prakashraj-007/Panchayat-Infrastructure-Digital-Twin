from app.core.errors import not_implemented
from app.core.sample import sample_assets
from app.core.schemas import Asset, Saved
from app.features.asset_map.schemas import NewAsset


def list_assets() -> list[Asset]:
    return sample_assets()


def add_asset(asset: NewAsset) -> Saved:
    not_implemented("adding an asset")
