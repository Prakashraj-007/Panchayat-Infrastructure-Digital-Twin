# road-segments

Roads split into segments coloured by condition. Also adds a layer to the asset map.

**Owner:** Member 2

## What is mocked

- `service.py` returns fixed example records. "501" endpoints save nothing.

## Data needed

- `assets` (each section is a road asset whose `parent_id` is the main road), inspections and confirmed `ai_results`

## API endpoints

| Method | Path | Purpose | Now |
|---|---|---|---|
| GET | `/api/road-segments/roads` | Roads with their segments | Example |

## Done means

- A road's line is split by the backend and each section is stored as a child asset.
- Segment condition comes from confirmed inspections and photo reports.
- The segment list, this map and the asset map layer always agree.
- `service.py` reads and writes the database, and no longer uses `core/sample.py`.

Screens: `frontend/src/features/road-segments`.
