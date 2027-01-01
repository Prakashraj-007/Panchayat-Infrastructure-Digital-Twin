# road-segments

Roads split into segments coloured by condition. Also adds a layer to the asset map.

**Owner:** Member 2

## What is mocked

- Only when `VITE_USE_MOCK=true` (sample OpenStreetMap road shapes and invented conditions in `mock.ts`).
- When `VITE_USE_MOCK=false`, reads real roads, 200 m segments, conditions and history from the backend and supports splitting unsplit roads.

## Data needed

- `assets` / `assets_geo` (each section is a road asset whose `parent_id` is the main road), `panchayats`, `inspections`, `works`

## API endpoints

| Method | Path | Purpose | Now |
|---|---|---|---|
| GET | `/api/road-segments/roads` | Roads with their segments, conditions and history | Real |
| POST | `/api/road-segments/roads/{asset_id}/split` | Split an older road into 200 m segments. Officers only | Real |

## Done means

- New roads are split by themselves when an officer adds or approves them. The button is for older roads.
- A segment has no passport of its own: the road's passport shows what was recorded on each segment.
- A road's line is split by the backend and each section is stored as a child asset.
- Segment condition comes from confirmed inspections and photo reports.
- Every segment is saved or none. An end under 20 m joins the segment before it.
- Segments are not counted as extra roads on the dashboard, the maps or the asset list.
- The segment list, this map and the asset map layer always agree.
- `VITE_USE_MOCK=false` works for every screen in this feature.
