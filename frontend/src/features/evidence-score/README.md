# evidence-score

Evidence score with reasons, a review queue and a before/after view.

**Owner:** Member 4

## What is mocked

- Scores and reasons are fixed.
- The before and after pictures are drawings.
- "Accept evidence" and "Ask for more" are not saved.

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
- `VITE_USE_MOCK=false` works for every screen in this feature.
