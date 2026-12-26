from app.core.sample import sample_asset
from app.features.map_3d.schemas import AssetModel


def list_models() -> list[AssetModel]:
    tank = sample_asset("KK-RJ-OT-01")
    return [
        AssetModel(asset_id=tank.id, name=tank.name, panchayat=tank.panchayat, type="tank",
                   condition=tank.condition, lng=tank.lng, lat=tank.lat, rotation=0),
    ]
