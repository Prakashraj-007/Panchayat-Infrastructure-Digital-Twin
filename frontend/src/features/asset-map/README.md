# asset-map

2D map with filters, condition colours and "Add asset" with GPS.

**Owner:** Member 3

## What is mocked

- Nothing on the map when `VITE_USE_MOCK=false`: assets come from the database. Filters run in the browser.
- With sample data, "Add asset" saves nothing. GPS is real.
- Not built yet: photos on the form, and a warning for positions outside the panchayat (only positions outside the district are refused).

- Real too: a marked road follows the map. The backend asks a public OSRM server that uses OpenStreetMap (`ROAD_PATH_URL`), and sends only the marked points. A road the map does not show is drawn with straight lines.
- Roads from a CSV file are still straight lines, and are not split by themselves.

## Roads

- A road is one asset. It is saved whole, or as separate assets that end at the junctions the user chooses.
- It is split into 200 m segments when an officer adds or approves it (`backend/app/core/roads.py`).
- A road shows the worst condition found on it or on any of its segments.

## Data needed

- `assets_geo`, `panchayats`, `inspections`

## API endpoints

| Method | Path | Purpose | Now |
|---|---|---|---|
| GET | `/api/asset-map/assets` | All assets the user may see | Real |
| GET | `/api/asset-map/panchayats` | Panchayats the user may add assets to | Real |
| POST | `/api/asset-map/assets` | Add an asset, with its sizes if known | Real |
| POST | `/api/asset-map/road-path` | Fit marked points to the real road, and list its junctions. Saves nothing | Real |
| POST | `/api/asset-map/assets/{asset_id}/verify` | Officer approves an asset added by field staff | Real |
| POST | `/api/asset-map/import` | Check a CSV file; with `save`, add its good rows | Real |

## Done means

- The map shows assets from the database for the user's area.
- A new asset is saved with its GPS position and appears on the map.
- Positions far outside the panchayat are questioned before saving.
- The map stays smooth with 1,000 assets.
- `VITE_USE_MOCK=false` works for every screen in this feature.
