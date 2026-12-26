# asset-map

2D map with filters, condition colours and "Add asset" with GPS.

**Owner:** Member 3

## What is mocked

- `service.py` returns fixed example records. "501" endpoints save nothing.

## Data needed

- `assets`, `panchayats`

## API endpoints

| Method | Path | Purpose | Now |
|---|---|---|---|
| GET | `/api/asset-map/assets` | All assets | Example |
| POST | `/api/asset-map/assets` | Add an asset | 501 |

## Done means

- The map shows assets from the database for the user's area.
- A new asset is saved with its GPS position and appears on the map.
- Positions far outside the panchayat are questioned before saving.
- The map stays smooth with 1,000 assets.
- `service.py` reads and writes the database, and no longer uses `core/sample.py`.

Screens: `frontend/src/features/asset-map`.
