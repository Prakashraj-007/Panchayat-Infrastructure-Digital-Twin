from app.core.errors import not_found, not_implemented
from app.core.sample import days
from app.core.schemas import Saved
from app.features.evidence_score.schemas import EvidenceItem, Review, ScoreReason


def list_queue() -> list[EvidenceItem]:
    return [
        EvidenceItem(
            id="EV-28", asset_id="KK-RJ-RD-01", asset_name="Rajakkamangalam main link road",
            work="Example pothole patching", submitted_on=days(-7), score=55,
            reasons=[
                ScoreReason(label="Before and after photos", detail="Both photos are present.", points=30, max_points=30),
                ScoreReason(label="GPS near the asset", detail="Photos were taken within 20 m.", points=25, max_points=25),
                ScoreReason(label="Other checks", detail="Not filled in this example.", points=0, max_points=45),
            ],
        ),
    ]


def get_item(item_id: str) -> EvidenceItem:
    for item in list_queue():
        if item.id == item_id:
            return item
    not_found(f"evidence {item_id}")


def save_review(item_id: str, review: Review) -> Saved:
    not_implemented("saving a review decision")
