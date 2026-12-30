# asset-map

2D map with filters, condition colours and "Add asset" with GPS.

**Owner:** Member 3

## What is mocked

- Nothing. Photos on the form are not built yet.

## Sizes

- `sizes.py` holds the allowed sizes for each type. Keep it the same as `sizeFields.ts` in the frontend.
- They are saved as text in `specs`, such as `Height: 12 m`. The 3D map reads them there.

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
- `service.py` reads and writes the database, and no longer uses `core/sample.py`.

Screens: `frontend/src/features/asset-map`.
