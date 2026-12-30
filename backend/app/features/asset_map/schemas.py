from datetime import date
from typing import Annotated
from uuid import UUID

from pydantic import Field

from app.core.schemas import ApiModel, AssetType, Condition, Saved


class MapAsset(ApiModel):
    id: str
    name: str
    type: AssetType
    condition: Condition | None  # empty until the first inspection
    block: str
    panchayat: str
    lng: float
    lat: float
    geometry: dict  # GeoJSON point, line or area
    last_inspected_on: date | None
    verified: bool  # false until an officer approves an asset added by field staff


class Panchayat(ApiModel):
    id: str
    name: str
    block: str


# A little more than Kanniyakumari district, so a wrong position is refused.
LNG_RANGE, LAT_RANGE = (76.95, 77.75), (7.95, 8.7)
Lng = Annotated[float, Field(ge=LNG_RANGE[0], le=LNG_RANGE[1])]
Lat = Annotated[float, Field(ge=LAT_RANGE[0], le=LAT_RANGE[1])]


class NewAsset(ApiModel):
    """There is no condition here: the first inspection sets it."""

    name: str = Field(min_length=1, max_length=200, pattern=r"\S")
    type: AssetType
    panchayat_id: UUID
    points: list[tuple[Lng, Lat]] = Field(min_length=1, max_length=500)
    inspection_every_days: int | None = Field(default=None, ge=1, le=3650)  # empty = no routine inspections
    sizes: dict[str, float] = {}  # such as height_m; the allowed ones are in sizes.py


class NewAssetSaved(Saved):
    id: str
    verified: bool


class ImportRow(ApiModel):
    row: int  # the row number a spreadsheet shows; the headings are row 1
    name: str
    problems: list[str]  # empty when the row is good


class ImportResult(ApiModel):
    rows: list[ImportRow]
    saved: int  # 0 while only checking
