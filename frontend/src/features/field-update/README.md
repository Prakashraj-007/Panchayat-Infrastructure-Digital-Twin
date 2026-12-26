# field-update

Nearby assets, photo, checklist and offline status for field staff.

**Owner:** Member 2

## What is mocked

- Nearby assets and distances are fixed. They ignore the phone's position.
- The count of waiting updates. Only the online or offline state is real.
- Photos stay in the browser. "Send update" saves nothing.

## Data needed

- `assets`, `inspections`, `photos`
- Supabase Storage for photos

## API endpoints

| Method | Path | Purpose | Now |
|---|---|---|---|
| GET | `/api/field-update/nearby` | Assets near the user (will need `lat` and `lng`) | Example |
| GET | `/api/field-update/forms/{asset_id}` | Asset and its checklist | Example |
| POST | `/api/field-update/updates` | Send an update | 501 |

## Done means

- Nearby assets are sorted by real distance from the phone.
- An update made offline is kept on the phone and sent once when the connection returns.
- The photo is uploaded with its time and position.
- The checklist answers appear in the asset's inspection history.
- Offline maps, if wanted, use a tile source that allows them. OpenStreetMap's public server does not.
- `VITE_USE_MOCK=false` works for every screen in this feature.
