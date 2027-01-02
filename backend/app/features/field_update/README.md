# field-update

Nearby assets, photo, checklist and offline status for field staff.

**Owner:** Member 2

## What is mocked

- `GET /api/field-update/forms/{asset_id}` returns fixed example data.
- `GET /api/field-update/nearby` is real and uses the `nearby_assets` database function.
- `POST /api/field-update/updates` is real, accepts an optional client `id`, and is idempotent on lost-reply retries.
- `POST /api/field-update/inspections/{inspection_id}/photos` is real, saves via `core/photos.py`, and skips duplicate `(inspection_id, file_hash)` uploads on lost-reply retries.
- `POST /api/field-update/repair-requests` is real and creates a repair request linked to the inspection and asset (approval is owned by Member 1 in `asset-passport`).

## Data needed

- `assets`, `inspections`, `photos`, `repair_requests`
- Database function `nearby_assets` (`docs/schema.sql`)
- Supabase Storage for photos

## API endpoints

| Method | Path | Purpose | Now |
|---|---|---|---|
| GET | `/api/field-update/nearby?lat=&lng=&limit=` | Assets near the user | Real |
| GET | `/api/field-update/forms/{asset_id}` | Asset and its checklist | Example |
| POST | `/api/field-update/updates` | Save an inspection with its checklist and condition | Real |
| POST | `/api/field-update/inspections/{inspection_id}/photos` | Upload a photo for an inspection (form upload) | Real |
| POST | `/api/field-update/repair-requests` | Submit a repair request linked to a saved inspection | Real |
| GET | `/api/field-update/tasks` | Signed-in user's open tasks (overdue first) | Real |
| POST | `/api/field-update/tasks/{task_id}/complete` | Complete a task using a saved inspection | Real |
| POST | `/api/field-update/tasks/generate-routine` | Create due routine tasks without duplicates (officers/admins) | Real |

## Done means

- Nearby assets are sorted by real distance from the phone.
- An update made offline is kept on the phone and sent once when the connection returns.
- The photo is uploaded with its time and position.
- The checklist answers appear in the asset's inspection history.
- Offline maps, if wanted, use a tile source that allows them. OpenStreetMap's public server does not.
- `service.py` reads and writes the database, and no longer uses `core/sample.py`.

Screens: `frontend/src/features/field-update`.
