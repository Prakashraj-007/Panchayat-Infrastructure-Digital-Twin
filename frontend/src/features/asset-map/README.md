# asset-map

2D map with filters, condition colours and "Add asset" with GPS.

**Owner:** Member 3

## What is mocked

- The asset list. Filters run in the browser on that list.
- "Add asset" sends the form but nothing is saved. GPS is real.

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
- `VITE_USE_MOCK=false` works for every screen in this feature.
