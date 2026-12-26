# road-segments

Roads split into segments coloured by condition. Also adds a layer to the asset map.

**Owner:** Member 2

## What is mocked

- Segments, conditions and findings are invented. Road shapes come from OpenStreetMap.
- Splitting into equal lengths happens in `mock.ts`.

## Data needed

- `assets` (road line), `road_segments`, confirmed `photo_reports`

## API endpoints

| Method | Path | Purpose | Now |
|---|---|---|---|
| GET | `/api/road-segments/roads` | Roads with their segments | Example |

## Done means

- A road's line is split into segments by the backend and stored.
- Segment condition comes from confirmed inspections and photo reports.
- The segment list, this map and the asset map layer always agree.
- `VITE_USE_MOCK=false` works for every screen in this feature.
