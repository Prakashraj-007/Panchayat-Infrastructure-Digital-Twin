# field-update

Nearby assets, photo, checklist and offline status for field staff.

**Owner:** Member 2

## What is mocked

- The nearby list uses real GPS and the `nearby_assets` database function when `VITE_USE_MOCK=false`.
- The update form asset and checklist still come from sample data (`GET /api/field-update/forms/{asset_id}`).
- "Send update" saves a new inspection with its checklist and condition when `VITE_USE_MOCK=false`. Photos stay in the browser.
- The count of waiting updates. Only the online or offline state is real.

## Data needed

- `assets`, `inspections`, `photos`
- Database function `nearby_assets` (`docs/schema.sql`)
- Supabase Storage for photos

## API endpoints

| Method | Path | Purpose | Now |
|---|---|---|---|
| GET | `/api/field-update/nearby?lat=&lng=&limit=` | Assets near the user | Real |
| GET | `/api/field-update/forms/{asset_id}` | Asset and its checklist | Example |
| POST | `/api/field-update/updates` | Save an inspection with its checklist and condition | Real |

## Done means

- Nearby assets are sorted by real distance from the phone.
- An update made offline is kept on the phone and sent once when the connection returns.
- The photo is uploaded with its time and position.
- The checklist answers appear in the asset's inspection history.
- Offline maps, if wanted, use a tile source that allows them. OpenStreetMap's public server does not.
- `VITE_USE_MOCK=false` works for every screen in this feature.
