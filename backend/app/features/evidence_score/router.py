from fastapi import APIRouter

from app.core.schemas import Saved
from app.features.evidence_score import service
from app.features.evidence_score.schemas import EvidenceItem, Review

router = APIRouter()


@router.get("/queue")
def get_queue() -> list[EvidenceItem]:
    return service.list_queue()


@router.get("/items/{item_id}")
def get_item(item_id: str) -> EvidenceItem:
    return service.get_item(item_id)


@router.post("/items/{item_id}/review")
def post_review(item_id: str, review: Review) -> Saved:
    return service.save_review(item_id, review)
