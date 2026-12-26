from datetime import date
from typing import Literal

from app.core.schemas import ApiModel, Condition


class DraftReport(ApiModel):
    id: str
    asset_id: str
    road: str
    taken_on: date
    defect: str
    severity: Condition
    position: str
    description: str
    status: Literal["draft", "confirmed"]
