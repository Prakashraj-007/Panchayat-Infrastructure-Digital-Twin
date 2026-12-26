# repair-priority

Ranked repair list with reasons.

**Owner:** Member 5

## What is mocked

- `service.py` returns fixed example records. "501" endpoints save nothing.

## Data needed

- `assets`, `inspections`, `works`
- Agreed weights for safety, condition, people served and cost

## API endpoints

| Method | Path | Purpose | Now |
|---|---|---|---|
| GET | `/api/repair-priority/ranking` | Ranked repairs | Example |

## Done means

- The order is worked out from real data with agreed weights.
- Every rank shows its reasons in plain words.
- The same data always gives the same order.
- Officers can change the order with a written reason.
- `service.py` reads and writes the database, and no longer uses `core/sample.py`.

Screens: `frontend/src/features/repair-priority`.
