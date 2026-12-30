# map-3d

Realistic 3D tanks, buildings, streetlights, ponds, roads and drains in real size, with day, evening and night light. The first click selects a model; the second opens its passport. No defect marking.

**Owner:** Member 3

## What is mocked

- Nothing in the list of assets when `VITE_USE_MOCK=false`. Sample drain lines and directions are invented.
- Models are built by code from the recorded sizes. They are not scans. A missing size gets a standard one, and the card says which.
- Trees, grass, painted names and small details are decoration.

## How it is built

- `components/tank.ts`, `building.ts`, `pond.ts`, `streetlight.ts` and `lines.ts` (roads and drains) each build one kind of model.
- `textures.ts` paints concrete, stone, tiles, grass and water by code. There are no model or picture files to download.
- `modelLayer.ts` keeps only the nearest models, one built per frame. On a slow device it lowers sharpness, then turns shadows off.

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
- `VITE_USE_MOCK=false` works for every screen in this feature.
