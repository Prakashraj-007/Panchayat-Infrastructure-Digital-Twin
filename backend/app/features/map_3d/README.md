# map-3d

Every asset for the 3D map: tanks, buildings, streetlights, ponds, roads and drains. No defect marking.

**Owner:** Member 3

## What is mocked

- Nothing.

## Data needed

- `assets_geo`, `panchayats`
- Sizes in `specs`, written with a unit: `Height`, `Capacity`, `Floors`, `Floor area`, `Surface area`, `Width`, `Depth`, `Type`, `Surface`, `Direction` (degrees from north)

## API endpoints

| Method | Path | Purpose | Now |
|---|---|---|---|
| GET | `/api/map-3d/models` | Every asset with its shape, direction and recorded sizes | Real |

## Done means

- Models use each asset's recorded height and size.
- Every tank, building, streetlight and pond in the user's area is shown.
- It runs smoothly on a mid-range Android phone.
- Clicking or tapping any model opens the right passport.
- `service.py` reads and writes the database, and no longer uses `core/sample.py`.

Screens: `frontend/src/features/map-3d`.
