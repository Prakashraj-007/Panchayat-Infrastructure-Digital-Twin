# duplicate-alerts

Proposed work form and overlap warnings.

**Owner:** Member 1

## What is mocked

- Every check returns the same two warnings, whatever is typed.

## Data needed

- `works` with their area, `assets`
- Agreed rules for distance, time gap and type of work

## API endpoints

| Method | Path | Purpose | Now |
|---|---|---|---|
| GET | `/api/duplicate-alerts/warnings` | Recent warnings | Example |
| POST | `/api/duplicate-alerts/check` | Check a proposed work | 501 |

## Done means

- The proposed place is chosen on the map.
- Overlaps are found from distance, dates and type of work with PostGIS.
- Each warning explains why it appeared.
- Staff can continue with a written reason. The check never blocks a work on its own.
- `VITE_USE_MOCK=false` works for every screen in this feature.
