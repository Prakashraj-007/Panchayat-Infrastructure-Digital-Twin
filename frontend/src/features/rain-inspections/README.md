# rain-inspections

"Simulate heavy rain" button and after-rain checklists.

**Owner:** Member 5

## What is mocked

- The rainfall and asset list are fixed.
- Finished inspections are not saved.

## Data needed

- `assets`, `flood_events`, `tasks`, `inspections`
- Open-Meteo forecast
- An agreed rainfall limit

## API endpoints

| Method | Path | Purpose | Now |
|---|---|---|---|
| GET | `/api/rain-inspections/simulation` | Sample rain and inspection list | Example |
| POST | `/api/rain-inspections/inspections` | Record an inspection | 501 |

## Done means

- Rain above the agreed limit creates an inspection list by itself.
- Assets are chosen by type, condition and location.
- Finished checklists appear in the asset's history.
- The simulation stays available for training and is clearly marked.
- `VITE_USE_MOCK=false` works for every screen in this feature.
