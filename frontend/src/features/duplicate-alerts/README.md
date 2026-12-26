# duplicate-alerts

Proposed work form and overlap warnings.

**Owner:** Member 1

## What is mocked

- With `VITE_USE_MOCK=true`, every check returns the same two warnings. With `false`, the check is real.

## Data needed

- `works`, `assets`
- Database functions `work_overlaps` and `open_work_overlaps` (`docs/schema_update_2.sql`)

## Rules

- Flagged: any work on the same asset, its road or its segments, or the same type of work within 10 m.
- Finished works count for 24 months. Open works and active warranties always count.
- The next segment of the same road is not flagged.

## API endpoints

| Method | Path | Purpose | Now |
|---|---|---|---|
| GET | `/api/duplicate-alerts/assets` | Assets to choose from | Real |
| GET | `/api/duplicate-alerts/warnings` | Open works that may repeat earlier ones | Real |
| POST | `/api/duplicate-alerts/check` | Check a proposed work | Real |
| POST | `/api/duplicate-alerts/works` | Approve the work; needs a reason if there are warnings | Real |

## Done means

- The asset is chosen from a list. Choosing it on the map is not built.
- Overlaps are found from distance, dates and type of work with PostGIS.
- Each warning explains why it appeared.
- Staff can continue with a written reason. The check never blocks a work on its own.
- `VITE_USE_MOCK=false` works for every screen in this feature.
