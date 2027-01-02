# field-update

Nearby assets, photo, checklist and offline status for field staff.

**Owner:** Member 2

## What is mocked

- The nearby list uses real GPS and the `nearby_assets` database function when `VITE_USE_MOCK=false`.
- The update form asset and checklist still come from sample data (`GET /api/field-update/forms/{asset_id}`).
- "Send update" saves a new inspection with its checklist, condition, and optional photo (with GPS, accuracy, and capture time) when `VITE_USE_MOCK=false`. Large photos (> 1.5 MB) are compressed in the browser before upload.
- After an inspection is saved, staff can submit a repair request linked to it (`POST /api/field-update/repair-requests`). Officers approve or reject requests in `asset-passport` (Member 1).
- Offline inspections (with original capture time, GPS and photo blob) are stored per user in IndexedDB when `VITE_USE_MOCK=false`, show Pending / Failed / Synced status, and sync automatically when back online without duplicating records on retries.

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
- `VITE_USE_MOCK=false` works for every screen in this feature.
