# map-3d

3D tanks, buildings, streetlight poles and ponds with a raised edge. Clicking a model opens its passport. No defect marking.

**Owner:** Member 3

## What is mocked

- `service.py` returns fixed example records. "501" endpoints save nothing.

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
- `service.py` reads and writes the database, and no longer uses `core/sample.py`.

Screens: `frontend/src/features/map-3d`.
