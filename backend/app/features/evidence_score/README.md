# evidence-score

Evidence score with reasons, a review queue and a before/after view.

**Owner:** Member 4

## What is mocked

- `service.py` returns fixed example records. "501" endpoints save nothing.

## Data needed

- `works`, `photos` (score, reasons, review status and reason)
- Scoring rules as in `docs/FEATURES.md`

## API endpoints

| Method | Path | Purpose | Now |
|---|---|---|---|
| GET | `/api/evidence-score/queue` | Works waiting for review | Example |
| GET | `/api/evidence-score/items/{item_id}` | One score with reasons | Example |
| POST | `/api/evidence-score/items/{item_id}/review` | Save the decision | 501 |

## Done means

- The score is worked out from real photos, dates, positions and checklists.
- Every point lost has a reason that staff can understand and fix.
- The decision is saved with the reviewer's name and time.
- A score of 70 or more is accepted automatically. Lower scores wait for an officer, who gives a reason.
- Nobody can review a photo they uploaded.
- `service.py` reads and writes the database, and no longer uses `core/sample.py`.

Screens: `frontend/src/features/evidence-score`.
