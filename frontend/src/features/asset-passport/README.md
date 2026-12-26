# asset-passport

Asset list and passport: details, work history, old-record linking, repair entry and closing.

**Owner:** Member 1

## What is mocked

- With `VITE_USE_MOCK=true`, everything. With `false`, the list and passport come from the database.
- Closing a repair and linking a record are not saved. Adding a repair is saved when `VITE_USE_MOCK=false`.

## Data needed

- `assets`, `works`, `inspections`, `old_records`
- Scanned old registers in Supabase Storage

## API endpoints

| Method | Path | Purpose | Now |
|---|---|---|---|
| GET | `/api/asset-passport/assets` | Asset list | Real |
| GET | `/api/asset-passport/assets/{asset_id}` | One passport | Real |
| POST | `/api/asset-passport/assets/{asset_id}/repairs` | Add a repair | Real |
| POST | `/api/asset-passport/repairs/{work_id}/close` | Close a repair | 501 |
| POST | `/api/asset-passport/assets/{asset_id}/old-records` | Link an old record | 501 |

## Done means

- Repairs can be added and closed, and the history updates at once.
- Closing a repair asks for a completion date, final cost and photo.
- Old records can be linked and unlinked, with the user recorded.
- Links to a passport keep working for every asset ID.
- `VITE_USE_MOCK=false` works for every screen in this feature.
