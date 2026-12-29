from datetime import date
from typing import Annotated, Literal

from pydantic import Field

from app.core.schemas import ApiModel, Condition

Share = Annotated[float, Field(ge=0, le=1)]


class Defect(ApiModel):
    kind: Literal["D00", "D10", "D20", "D40"]
    confidence: Share | None = None  # empty when staff added it
    box: tuple[Share, Share, Share, Share] | None = None  # centre x, centre y, width, height


class Road(ApiModel):
    id: str
    name: str


class Report(ApiModel):
    id: str
    asset_id: str
    road: str
    taken_on: date
    photo_url: str | None
    found: list[Defect]  # what the AI found
    suggested: Condition | None
    defects: list[Defect]  # confirmed by staff, or the AI's while it is a draft
    condition: Condition | None
    notes: str
    status: Literal["draft", "confirmed"]


class NewReport(ApiModel):
    id: str


class Confirmation(ApiModel):
    defects: list[Defect] = Field(max_length=100)
    condition: Condition
    notes: str = Field(default="", max_length=2000)
