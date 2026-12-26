# map-3d

3D tanks, buildings, streetlight poles and ponds with a raised edge. Clicking a model opens its passport. No defect marking.

**Owner:** Member 3

## What is mocked

- Models are standard shapes, drawn larger than life. They are not measured from the real asset.
- Building directions are invented.

## Data needed

- `assets`, with height, size and direction in `specs`

## API endpoints

| Method | Path | Purpose | Now |
|---|---|---|---|
| GET | `/api/map-3d/models` | Models and positions | Example |

## Done means

- Models use each asset's recorded height and size.
- Every tank, building, streetlight and pond in the user's area is shown.
- It runs smoothly on a mid-range Android phone.
- Clicking or tapping any model opens the right passport.
- `VITE_USE_MOCK=false` works for every screen in this feature.
