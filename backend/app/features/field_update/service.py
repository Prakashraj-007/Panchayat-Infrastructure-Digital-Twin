from app.core.errors import not_implemented
from app.core.sample import sample_asset, sample_assets
from app.core.schemas import Saved
from app.features.field_update.schemas import FieldUpdate, NearbyAsset, UpdateForm


def list_nearby() -> list[NearbyAsset]:
    return [NearbyAsset(asset=a, distance_m=85 + 45 * i) for i, a in enumerate(sample_assets())]


def get_form(asset_id: str) -> UpdateForm:
    return UpdateForm(asset=sample_asset(asset_id), checklist=["Example check 1", "Example check 2"])


def save_update(update: FieldUpdate) -> Saved:
    not_implemented("saving a field update")
