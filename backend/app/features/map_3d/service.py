"""Assets for the 3D map, read from the database. `asset_id` in the API is the asset's `code`."""

import re

from app.core.database import Database
from app.core.places import position
from app.core.roads import SEGMENTS, include_segments
from app.features.map_3d.schemas import AssetModel


def _direction(specs: dict[str, str]) -> float:
    """The recorded direction in degrees from north, for example "25" or "25 degrees". 0 if not recorded."""
    text = next((value for key, value in specs.items() if key.strip().lower() == "direction"), "")
    found = re.match(r"\s*(-?\d+(?:\.\d+)?)", text)
    return float(found.group(1)) % 360 if found else 0


def list_models(db: Database) -> list[AssetModel]:
    """The database returns only the assets this user may see."""
    rows, places, segments = db.select_every_all(
        ("assets_geo", {
            "select": "id,code,name,type,condition,panchayat_id,specs,geojson", "active": "is.true",
            "parent_id": "is.null", "order": "code",  # the parts of a road would lie on top of it
        }),
        ("panchayats", {"select": "id,name", "order": "id"}),
        SEGMENTS,
    )
    include_segments(rows, segments)
    panchayats = {p["id"]: p["name"] for p in places}
    models = []
    for row in rows:
        lng, lat = position(row["geojson"])
        specs = {key: str(value) for key, value in (row["specs"] or {}).items()}
        models.append(AssetModel(
            asset_id=row["code"], name=row["name"], panchayat=panchayats[row["panchayat_id"]], type=row["type"],
            condition=row["condition"], lng=lng, lat=lat, geometry=row["geojson"], rotation=_direction(specs), specs=specs,
        ))
    return models
