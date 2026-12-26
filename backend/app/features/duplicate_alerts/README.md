# duplicate-alerts

Proposed work form and overlap warnings.

**Owner:** Member 1

## What is mocked

- `service.py` returns fixed example records. "501" endpoints save nothing.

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
- `service.py` reads and writes the database, and no longer uses `core/sample.py`.

Screens: `frontend/src/features/duplicate-alerts`.
