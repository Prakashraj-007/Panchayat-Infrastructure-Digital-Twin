# API

Every endpoint starts with `/api/<feature>`. Try them at http://127.0.0.1:8000/docs while the backend runs.

- **Example** returns one or two sample records.
- **501** is not implemented and says so.
- JSON is camelCase, dates are `YYYY-MM-DD`, and costs are in rupees.
- `asset-passport`, `duplicate-alerts` and `/api/auth/me` require sign-in. The other endpoints do not check who is calling yet.

Update this page when you change an endpoint. `GET /api/health` answers `{"status": "ok"}`.

## auth

| Method | Path | Purpose | Now |
|---|---|---|---|
| GET | `/api/auth/roles` | Roles to choose from | Example |
| POST | `/api/auth/login` | Sign in | Real |
| POST | `/api/auth/renew` | New tokens before the user must sign in again | Real |
| GET | `/api/auth/me` | The signed-in user | Real |

## asset-map

| Method | Path | Purpose | Now |
|---|---|---|---|
| GET | `/api/asset-map/assets` | All assets the user may see | Real |
| GET | `/api/asset-map/panchayats` | Panchayats the user may add assets to | Real |
| POST | `/api/asset-map/assets` | Add an asset, with its sizes if known. A road can be saved as several assets | Real |
| POST | `/api/asset-map/road-path` | Fit marked points to the real road, and list its junctions. Saves nothing | Real |
| POST | `/api/asset-map/assets/{asset_id}/verify` | Officer approves an asset added by field staff | Real |
| POST | `/api/asset-map/import` | Check a CSV file; with `save`, add its good rows | Real |

## asset-passport

| Method | Path | Purpose | Now |
|---|---|---|---|
| GET | `/api/asset-passport/assets` | Asset list | Real |
| GET | `/api/asset-passport/assets/{asset_id}` | One passport. A road includes its segments, and a segment opens its road | Real |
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

## field-update

| Method | Path | Purpose | Now |
|---|---|---|---|
| GET | `/api/field-update/nearby?lat=&lng=&limit=` | Assets near the user. A split road is listed once | Works |
| GET | `/api/field-update/tasks` | Open tasks: the user's own and the ones nobody has taken | Works |
| GET | `/api/field-update/forms?ids=&ids=` | Several forms at once, kept on the phone for use without a network | Works |
| GET | `/api/field-update/forms/{asset_id}` | Asset, checklist, road parts and open tasks | Works |
| POST | `/api/field-update/updates` | Save an inspection. The phone makes its `id` | Works |
| POST | `/api/field-update/inspections/{inspection_id}/photos` | Add a photo (form upload, with `photoId`) | Works |
| POST | `/api/field-update/tasks/{task_id}/finish` | Close a task with an inspection | Works |
| POST | `/api/field-update/repair-requests` | Ask for a repair. The phone makes its `id` | Works |

## photo-report

| Method | Path | Purpose | Now |
|---|---|---|---|
| GET | `/api/photo-report/roads` | Roads the user can report on | Works |
| GET | `/api/photo-report/reports` | The newest 50 reports | Works |
| GET | `/api/photo-report/reports/{report_id}` | One report | Works |
| POST | `/api/photo-report/drafts` | Photo to draft | Works, without AI |
| POST | `/api/photo-report/reports/{report_id}/confirm` | Confirm the checked report | Works |

## evidence-score

| Method | Path | Purpose | Now |
|---|---|---|---|
| GET | `/api/evidence-score/queue` | Works waiting for review | Example |
| GET | `/api/evidence-score/items/{item_id}` | One score with reasons | Example |
| POST | `/api/evidence-score/items/{item_id}/review` | Save the decision | 501 |

## map-3d

| Method | Path | Purpose | Now |
|---|---|---|---|
| GET | `/api/map-3d/models` | Every asset with its shape, direction and recorded sizes | Real |

## road-segments

| Method | Path | Purpose | Now |
|---|---|---|---|
| GET | `/api/road-segments/roads` | Roads with their segments, conditions and history | Works |
| POST | `/api/road-segments/roads/{asset_id}/split` | Split an older road into 200 m segments. New roads are split by themselves. Officers only | Works |

## duplicate-alerts

| Method | Path | Purpose | Now |
|---|---|---|---|
| GET | `/api/duplicate-alerts/assets` | Assets to choose from | Real |
| GET | `/api/duplicate-alerts/warnings` | Open works that may repeat earlier ones | Real |
| POST | `/api/duplicate-alerts/check` | Check a proposed work | Real |
| POST | `/api/duplicate-alerts/works` | Approve the work; needs a reason if there are warnings | Real |

## warranty-watch

| Method | Path | Purpose | Now |
|---|---|---|---|
| GET | `/api/warranty-watch/warranties` | Warranties ending soon | Example |
| GET | `/api/warranty-watch/warranties/{asset_id}/notice` | Notice draft | Example |
| POST | `/api/warranty-watch/warranties/{asset_id}/inspections` | Plan an inspection | 501 |

## rain-inspections

| Method | Path | Purpose | Now |
|---|---|---|---|
| GET | `/api/rain-inspections/simulation` | Sample rain and inspection list | Example |
| POST | `/api/rain-inspections/inspections` | Record an inspection | 501 |

## repair-priority

| Method | Path | Purpose | Now |
|---|---|---|---|
| GET | `/api/repair-priority/ranking` | Ranked repairs | Example |

## dashboard

| Method | Path | Purpose | Now |
|---|---|---|---|
| GET | `/api/dashboard/summary` | Everything on the dashboard, for the signed-in user | Real |
| GET | `/api/dashboard/lists/{kind}` | The records behind one number | Real |
