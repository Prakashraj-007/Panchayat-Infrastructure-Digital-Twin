# asset-passport

Asset list and passport: details, work history, old-record linking, repair entry and closing.

**Owner:** Member 1

## What is mocked

- With `VITE_USE_MOCK=true`, everything, and nothing is saved. With `false`, everything uses the database.
- Field staff send repair requests from field-update (Member 2), which is not built. `docs/test_data.sql` adds one to try.

## Data needed

- `assets`, `works`, `inspections`, `photos`, `repair_requests`, `old_records`
- Database functions `approve_request`, `work_overlaps` and `staff_names` (`docs/schema_update_2.sql`)
- Scanned old registers in Supabase Storage

## API endpoints

| Method | Path | Purpose | Now |
|---|---|---|---|
| GET | `/api/asset-passport/assets` | Asset list | Real |
| GET | `/api/asset-passport/assets/{asset_id}` | One passport | Real |
| GET | `/api/asset-passport/assets/{asset_id}/overlaps` | Duplicate and warranty warnings before adding a repair | Real |
| POST | `/api/asset-passport/assets/{asset_id}/repairs` | Add a repair; needs a reason if there are warnings | Real |
| POST | `/api/asset-passport/repairs/{work_id}/start` | Mark an approved repair as started | Real |
| POST | `/api/asset-passport/repairs/{work_id}/photos` | Add a before or after photo (form upload) | Real |
| POST | `/api/asset-passport/repairs/{work_id}/close` | Close a checked repair | Real |
| POST | `/api/asset-passport/repairs/{work_id}/send-back` | Refuse finished work, with a reason | Real |
| POST | `/api/asset-passport/assets/{asset_id}/old-records` | Link or unlink an old record | Real |
| GET | `/api/asset-passport/requests` | Repair requests | Real |
| GET | `/api/asset-passport/requests/{request_id}/overlaps` | Duplicate and warranty warnings for a request | Real |
| POST | `/api/asset-passport/requests/{request_id}/approve` | Approve, which creates the work | Real |
| POST | `/api/asset-passport/requests/{request_id}/reject` | Reject, with a reason | Real |

## Done means

- Repairs can be added and closed, and the history updates at once.
- Closing a repair asks for a completion date, final cost and photo.
- Old records can be linked and unlinked, with the user recorded.
- Links to a passport keep working for every asset ID.
- `VITE_USE_MOCK=false` works for every screen in this feature.
