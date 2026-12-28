from app.core.database import Database
from app.core.errors import not_implemented
from app.core.sample import sample_asset
from app.core.schemas import Saved
from app.features.field_update.schemas import FieldUpdate, NearbyAsset, NearbyAssetSummary, UpdateForm


def list_nearby(db: Database, lat: float, lng: float, limit: int = 20) -> list[NearbyAsset]:
    rows = db.call("nearby_assets", p_lat=lat, p_lng=lng, p_limit=limit)
    return [
        NearbyAsset(
            asset=NearbyAssetSummary(
                id=row["code"],
                name=row["name"],
                type=row["type"],
                condition=row["condition"],
            ),
            distance_m=round(row["distance_m"]),
        )
        for row in rows
    ]


def get_form(asset_id: str) -> UpdateForm:
    return UpdateForm(asset=sample_asset(asset_id), checklist=["Example check 1", "Example check 2"])


def save_update(update: FieldUpdate) -> Saved:
    not_implemented("saving a field update")
