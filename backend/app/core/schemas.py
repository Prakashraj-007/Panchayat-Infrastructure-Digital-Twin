"""Shapes used by several features. Keep in step with frontend/src/shared/types."""

from datetime import date
from typing import Literal

from pydantic import BaseModel, ConfigDict
from pydantic.alias_generators import to_camel

Role = Literal["district", "block", "panchayat", "field"]
AssetType = Literal["road", "tank", "drain", "building", "pond", "streetlight"]
Condition = Literal["good", "fair", "poor", "critical"]
WorkKind = Literal[
    "construction", "repair", "maintenance", "resurfacing", "desilting", "painting", "electrical", "other"
]


class ApiModel(BaseModel):
    """snake_case in Python, camelCase in JSON."""

    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)


class Asset(ApiModel):
    id: str
    name: str
    type: AssetType
    condition: Condition
    block: str
    panchayat: str
    lng: float
    lat: float
    built_on: date
    last_inspected_on: date
    warranty_ends_on: date | None
    contractor: str
    cost: int
    specs: dict[str, str]


class Saved(ApiModel):
    saved: bool
