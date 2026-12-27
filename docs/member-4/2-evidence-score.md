# 2. Evidence score

**Goal:** an officer sees doubtful photos, checks them, and accepts or rejects each one with a reason.

## How the score works

The database gives the score when a photo is saved (`score_photo` in `docs/schema.sql`). Every photo starts at 100.

| Reason saved in `trust_reasons` | Points removed |
|---|---|
| `No location` | 40 |
| `Over 100 m from asset` | 40 |
| `Photo used before` | 40 |
| `Captured time is in the future` | 0, but it is always checked |

So a score is 100, 60 or 20. A score of 70 or more needs no check, unless its time is in the future.

**The sample screens use different rules** (30, 25, 20, 15 and 10 points). Those were invented. Remove them.

## What changes

| Now | Change to |
|---|---|
| The list shows finished works | It shows **photos** waiting for a check |
| The ID is like `EV-28` | The ID is the photo's own ID |
| Five made-up checks | The real reasons, with points lost |
| Drawings | Real before and after photos |
| The decision is not saved | It is saved in `photos` |

## Step 1: Backend shapes

Replace `backend/app/features/evidence_score/schemas.py`:

```python file=evidence_score/schemas.py
from datetime import date
from typing import Literal

from pydantic import Field

from app.core.schemas import ApiModel


class ScoreReason(ApiModel):
    label: str
    points_lost: int


class EvidenceItem(ApiModel):
    id: str
    asset_id: str
    asset_name: str
    work: str | None  # empty when the photo belongs to an inspection
    submitted_on: date
    score: int
    reasons: list[ScoreReason]
    own_photo: bool  # the signed-in user took it, so they cannot review it


class EvidenceDetail(EvidenceItem):
    photo_url: str | None
    before_url: str | None
    after_url: str | None
    review_status: Literal["pending", "accepted", "rejected"]


class Review(ApiModel):
    decision: Literal["accept", "reject"]
    reason: str = Field(min_length=1, max_length=1000, pattern=r"\S")
```

## Step 2: Backend work

Replace `service.py`:

```python file=evidence_score/service.py
from datetime import date, datetime, timedelta, timezone

from fastapi import HTTPException

from app.core.auth import officers_only
from app.core.database import Database
from app.core.errors import not_found
from app.core.schemas import Saved
from app.features.evidence_score.schemas import EvidenceDetail, EvidenceItem, Review, ScoreReason

INDIA = timezone(timedelta(hours=5, minutes=30))
GOOD_SCORE = 70
FUTURE = "Captured time is in the future"
# The database removes the points. This only explains them.
POINTS_LOST = {"No location": 40, "Over 100 m from asset": 40, "Photo used before": 40}
COLUMNS = "*,assets(code,name),works(title)"


def _day(timestamp: str) -> date:
    return datetime.fromisoformat(timestamp).astimezone(INDIA).date()


def _facts(db: Database, row: dict) -> dict:
    return {
        "id": row["id"],
        "asset_id": row["assets"]["code"],
        "asset_name": row["assets"]["name"],
        "work": row["works"] and row["works"]["title"],
        "submitted_on": _day(row["created_at"]),
        "score": row["trust_score"],
        "reasons": [ScoreReason(label=r, points_lost=POINTS_LOST.get(r, 0)) for r in row["trust_reasons"] or []],
        "own_photo": row["uploaded_by"] == db.user.id,
    }


def list_queue(db: Database) -> list[EvidenceItem]:
    """Photos waiting for a check, lowest score first."""
    rows = db.select(
        "photos", select=COLUMNS, review_status="eq.pending", order="trust_score,created_at",
        **{"or": f'(trust_score.lt.{GOOD_SCORE},trust_reasons.cs.{{"{FUTURE}"}})'},
    )
    return [EvidenceItem(**_facts(db, row)) for row in rows]


def get_item(db: Database, item_id: str) -> EvidenceDetail:
    rows = db.select("photos", select=COLUMNS, id=f"eq.{item_id}")
    if not rows:
        not_found("this photo")
    row = rows[0]
    newest = {}
    if row["work_id"]:
        others = db.select(
            "photos", select="path,stage", work_id=f"eq.{row['work_id']}",
            review_status="neq.rejected", order="captured_at",
        )
        newest = {p["stage"]: p["path"] for p in others}  # a later photo replaces an earlier one
    links = db.file_links("photos", list({row["path"], *newest.values()}))
    return EvidenceDetail(
        **_facts(db, row), review_status=row["review_status"], photo_url=links.get(row["path"]),
        before_url=links.get(newest.get("before")), after_url=links.get(newest.get("after")),
    )


def save_review(db: Database, item_id: str, review: Review) -> Saved:
    officers_only(db.user, "review a photo")
    if get_item(db, item_id).own_photo:
        raise HTTPException(403, "You took this photo. Another officer must review it.")
    changed = db.update(
        "photos",
        {"review_status": "accepted" if review.decision == "accept" else "rejected", "review_reason": review.reason.strip()},
        id=f"eq.{item_id}", review_status="eq.pending",
    )
    if not changed:
        raise HTTPException(409, "This photo is already reviewed.")
    return Saved(saved=True)
```

The database records who reviewed it. It also refuses a review of your own photo, even if the app forgets to check.

## Step 3: Backend addresses

Replace `router.py`. `get_db` also makes sign-in compulsory.

```python file=evidence_score/router.py
from uuid import UUID

from fastapi import APIRouter, Depends

from app.core.database import Database, get_db
from app.core.schemas import Saved
from app.features.evidence_score import service
from app.features.evidence_score.schemas import EvidenceDetail, EvidenceItem, Review

router = APIRouter()


@router.get("/queue")
def get_queue(db: Database = Depends(get_db)) -> list[EvidenceItem]:
    return service.list_queue(db)


@router.get("/items/{item_id}")
def get_item(item_id: UUID, db: Database = Depends(get_db)) -> EvidenceDetail:
    return service.get_item(db, str(item_id))


@router.post("/items/{item_id}/review")
def post_review(item_id: UUID, review: Review, db: Database = Depends(get_db)) -> Saved:
    return service.save_review(db, str(item_id), review)
```

## Step 4: Screens

1. **`api.ts`**: change the types to match `schemas.py`. JSON names are camelCase, so `points_lost` becomes `pointsLost`.
2. **`mock.ts`**: change the sample data to the same shape. Use only the real reasons, and scores of 100, 60 or 20.
3. **`ReviewQueuePage.tsx`**: change the text to "Photos waiting for a check". Show the work title, or "Inspection photo" when it is empty. Show a message when the list is empty.
4. **`ScorePage.tsx`**:
   - Show the photo itself, large enough to judge.
   - List each reason with its points lost.
   - When `ownPhoto` is true, hide the buttons and write "Another officer must review this photo."
   - When `sendDecision` returns `saved: true`, go back to the list. Call `notSaved` only when it is false.
   - Remove the `SampleNote`.
5. **`BeforeAfter.tsx`**: take `beforeUrl` and `afterUrl`. Use `<img>` in place of `RoadPicture`, both with `object-cover` and the same height. If one is missing, show the other with a note such as "No before photo", and no slider.

`components/Photos.tsx` in `asset-passport` shows how to handle a photo that cannot be opened.

## Step 5: Test it

Make test photos on an open repair, in **Assets → the road → Repairs**:

| Do this | Expected score |
|---|---|
| Choose an old photo from the gallery | 60, `No location` |
| Choose the same old photo again | 20, `No location` and `Photo used before` |
| Take a new photo far from the road, with location allowed | 60, `Over 100 m from asset` |

Then check:

- [ ] All three are in the review list, with 20 first.
- [ ] The person who added a photo cannot review it. The second officer can.
- [ ] A blank reason is refused.
- [ ] After a decision the photo leaves the list.
- [ ] Reviewing the same photo in two windows gives a clear message in the second.
- [ ] Field staff are refused, also at http://127.0.0.1:8000/docs.
- [ ] If every after photo of a repair is rejected, the repair cannot be closed in the asset passport.

## Limits to say openly

Location and time can be faked, and the app cannot detect it. A small edit also makes a reused photo look new, because only identical files are matched. The score helps an officer. It proves nothing.

Next: [Photo-to-report](3-photo-report.md)
