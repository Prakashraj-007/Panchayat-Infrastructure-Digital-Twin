# evidence-score

Evidence score with reasons, a review queue and a before/after view.

**Owner:** Member 4

## What is mocked

- `service.py` returns fixed example records. "501" endpoints save nothing.

## Data needed

- `works`, `photos`, `evidence_scores`
- Agreed scoring rules and points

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
- A person makes the decision. The score never accepts or rejects on its own.
- `service.py` reads and writes the database, and no longer uses `core/sample.py`.

Screens: `frontend/src/features/evidence-score`.
