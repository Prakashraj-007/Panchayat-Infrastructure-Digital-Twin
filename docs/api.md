# API

Every endpoint starts with `/api/<feature>`. Try them at http://127.0.0.1:8000/docs while the backend runs.

- **Example** returns one or two sample records.
- **501** is not implemented and says so.
- JSON is camelCase, dates are `YYYY-MM-DD`, and costs are in rupees.
- No endpoint checks who is calling yet.

Update this page when you change an endpoint. `GET /api/health` answers `{"status": "ok"}`.

## auth

| Method | Path | Purpose | Now |
|---|---|---|---|
| GET | `/api/auth/roles` | Roles to choose from | Example |
| POST | `/api/auth/login` | Sign in | Real |
| GET | `/api/auth/me` | The signed-in user | Real |

## asset-map

| Method | Path | Purpose | Now |
|---|---|---|---|
| GET | `/api/asset-map/assets` | All assets | Example |
| POST | `/api/asset-map/assets` | Add an asset | 501 |

## asset-passport

| Method | Path | Purpose | Now |
|---|---|---|---|
| GET | `/api/asset-passport/assets` | Asset list | Example |
| GET | `/api/asset-passport/assets/{asset_id}` | One passport | Example |
| POST | `/api/asset-passport/assets/{asset_id}/repairs` | Add a repair | 501 |
| POST | `/api/asset-passport/repairs/{work_id}/close` | Close a repair | 501 |
| POST | `/api/asset-passport/assets/{asset_id}/old-records` | Link an old record | 501 |

## field-update

| Method | Path | Purpose | Now |
|---|---|---|---|
| GET | `/api/field-update/nearby` | Assets near the user (will need `lat` and `lng`) | Example |
| GET | `/api/field-update/forms/{asset_id}` | Asset and its checklist | Example |
| POST | `/api/field-update/updates` | Send an update | 501 |

## photo-report

| Method | Path | Purpose | Now |
|---|---|---|---|
| GET | `/api/photo-report/reports` | All reports | Example |
| GET | `/api/photo-report/reports/{report_id}` | One report | Example |
| POST | `/api/photo-report/drafts` | Photo to draft | 501 |
| POST | `/api/photo-report/reports/{report_id}/confirm` | Confirm the checked report | 501 |

## evidence-score

| Method | Path | Purpose | Now |
|---|---|---|---|
| GET | `/api/evidence-score/queue` | Works waiting for review | Example |
| GET | `/api/evidence-score/items/{item_id}` | One score with reasons | Example |
| POST | `/api/evidence-score/items/{item_id}/review` | Save the decision | 501 |

## map-3d

| Method | Path | Purpose | Now |
|---|---|---|---|
| GET | `/api/map-3d/models` | Models and positions | Example |

## road-segments

| Method | Path | Purpose | Now |
|---|---|---|---|
| GET | `/api/road-segments/roads` | Roads with their segments | Example |

## duplicate-alerts

| Method | Path | Purpose | Now |
|---|---|---|---|
| GET | `/api/duplicate-alerts/warnings` | Recent warnings | Example |
| POST | `/api/duplicate-alerts/check` | Check a proposed work | 501 |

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
| GET | `/api/dashboard/summary?role={role}` | Everything on the dashboard | Example |
