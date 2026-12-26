from datetime import date
from typing import Literal

from app.core.schemas import ApiModel


class ScoreReason(ApiModel):
    label: str
    detail: str
    points: int
    max_points: int


class EvidenceItem(ApiModel):
    id: str
    asset_id: str
    asset_name: str
    work: str
    submitted_on: date
    score: int
    reasons: list[ScoreReason]


class Review(ApiModel):
    decision: Literal["accept", "ask-for-more"]
