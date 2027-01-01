# road-segments

Roads split into segments coloured by condition. Also adds a layer to the asset map.

**Owner:** Member 2

## What is mocked

- Nothing. Reads roads, segments, inspections and works from the database, and splits roads into 200 m segments saved as child assets (`parent_id`).

## Data needed

- `assets` / `assets_geo` (each section is a road asset whose `parent_id` is the main road), `panchayats`, `inspections`, `works`

## API endpoints

| Method | Path | Purpose | Now |
|---|---|---|---|
| GET | `/api/road-segments/roads` | Roads with their segments, conditions and history | Real |
| POST | `/api/road-segments/roads/{asset_id}/split` | Split a road into 200 m child segments (no duplicates) | Real |

## Done means

- A road's line is split by the backend and each section is stored as a child asset.
- Segment condition comes from confirmed inspections and photo reports.
- The segment list, this map and the asset map layer always agree.
- `service.py` reads and writes the database, and no longer uses `core/sample.py`.

Screens: `frontend/src/features/road-segments`.
