# asset-map

2D map with filters, condition colours and "Add asset" with GPS.

**Owner:** Member 3

## What is mocked

- Nothing on the map when `VITE_USE_MOCK=false`: assets come from the database. Filters run in the browser.
- With sample data, "Add asset" saves nothing. GPS is real.
- Not built yet: photos on the form, and a warning for positions outside the panchayat (only positions outside the district are refused).

## Data needed

- `assets_geo`, `panchayats`, `inspections`

## API endpoints

| Method | Path | Purpose | Now |
|---|---|---|---|
| GET | `/api/asset-map/assets` | All assets the user may see | Real |
| GET | `/api/asset-map/panchayats` | Panchayats the user may add assets to | Real |
| POST | `/api/asset-map/assets` | Add an asset, with its sizes if known | Real |
| POST | `/api/asset-map/assets/{asset_id}/verify` | Officer approves an asset added by field staff | Real |
| POST | `/api/asset-map/import` | Check a CSV file; with `save`, add its good rows | Real |

## Done means

- The map shows assets from the database for the user's area.
- A new asset is saved with its GPS position and appears on the map.
- Positions far outside the panchayat are questioned before saving.
- The map stays smooth with 1,000 assets.
- `VITE_USE_MOCK=false` works for every screen in this feature.
