# Panchayat Infrastructure Digital Twin: Feature Guide (KKH-25)

A web app for Rural Development officers and Village Panchayats that shows every asset, its condition and its work history. It is in English only, with no public access.

It covers what is done so far, the full workflow, and the work left for each of the 5 members.

**How to read it**
- **New** = not in the first guide. It needs team agreement, and most items need a database change (see [Database changes](#database-changes-needed)).
- *planned* = an API path that does not exist yet.
- Numeric limits are **proposals** to confirm as a team.

**Contents**
1. [Done so far](#1-done-so-far)
2. [Rules for everyone](#2-rules-for-everyone)
3. [Full workflow](#3-full-workflow)
4. [Member 1](#4-member-1-login-asset-passport-duplicate-alerts-database): Login, Asset passport, Duplicate alerts, database
5. [Member 2](#5-member-2-field-update-road-segments): Field update, Road segments
6. [Member 3](#6-member-3-asset-map-3d-map-dashboard): Asset map, 3D map, Dashboard
7. [Member 4](#7-member-4-photo-to-report-evidence-score): Photo-to-report, Evidence score
8. [Member 5](#8-member-5-warranty-watch-rain-inspections-repair-priority): Warranty watch, Rain inspections, Repair priority
9. [Build order](#9-build-order)
10. [Demo path](#10-demo-path)

---

## 1. Done so far

Status on **26 December 2026**. Update this section when a feature changes.

### Summary

| Part | Status |
| --- | --- |
| Screens for all 13 features | Done, with sample data |
| Backend routes for all 13 features | Done. Most return examples or "not implemented" |
| Database design (`docs/schema.sql`) | Written, with access rules and a test script |
| Sign-in with email and password | Built |
| Asset list and passport from the database | Built |
| Repair requests, add, check and close a repair | Built |
| Duplicate work and warranty check | Built |
| Everything else that saves data | Not built |
| Photo upload | Built for repairs; shared helper ready for other features |
| AI model, weather forecast | Not connected |

### By feature

| Member | Feature | Works with real data | Still sample or not built |
| --- | --- | --- | --- |
| 1 | Login | Sign-in and renewal; role and area from the database | Role picker, in sample mode only |
| 1 | Asset passport | Everything: repairs, requests, photos, old records | Nothing. Requests need Member 2's form |
| 1 | Duplicate alerts | Everything | Choosing the place on the map |
| 2 | Field update | Nothing | Nearby list, sending, photo upload, offline saving |
| 2 | Road segments | Nothing | Segments are invented |
| 3 | Asset map | Asset list, adding an asset, officer approval, CSV upload | Photos on the form |
| 3 | 3D map | All assets, with recorded sizes | Test on an ordinary phone |
| 3 | Dashboard | All numbers and their lists | Payment records, late works |
| 4 | Photo-to-report | Photo upload, drafts, marking defects on the photo, staff corrections, confirming | AI |
| 4 | Evidence score | Scoring rules are written in the database file | The screens do not use them yet |
| 5 | Warranty watch | Nothing | List, tasks, notice |
| 5 | Rain inspections | Nothing | Forecast, tasks, results |
| 5 | Repair priority | Nothing | The order is written by hand |

### Where the work is

Everything above is in `main` on GitHub. **Members 2 to 5:** start a new branch from the latest `main`. It has the sign-in and database helpers you need.

---

## 2. Rules for everyone

**Tech stack**

| Part | Technology |
| --- | --- |
| Frontend | React, Vite, TypeScript, Tailwind CSS, React Router |
| Map and 3D | MapLibre GL JS, OpenStreetMap tiles, Three.js |
| Phone | Responsive web app, installable as a PWA |
| Backend | Python, FastAPI, Pydantic |
| Database, login, photos | Supabase (PostgreSQL, PostGIS, Auth, Storage) |
| AI | YOLO (road damage only) |
| Weather | Open-Meteo |

**How a request travels:** screen → feature `api.ts` → FastAPI → Supabase. The user's login token goes with every request, so database access rules apply.

**Team rules**
- Work only in your own feature folders: `frontend/src/features/<name>` and `backend/app/features/<name>`.
- Never import from another feature. Share through `shared/`.
- Agree changes to `shared/`, `core/` or the database file with the team before they go into `main`.
- Never commit `.env`. The secret key never goes in the frontend.
- Work on a branch and open a pull request. Run lint and build first.
- Keep the "Sample data" label until your screen shows real data.
- Update your feature's README, `docs/api.md` and section 1 of this file when something becomes real.

**How to connect your feature to the database**
1. In your `router.py`, add `db: Database = Depends(get_db)` to the endpoint. This also requires sign-in.
2. In your `service.py`, read with `db.select(...)` or `db.select_all(...)`, and save with `db.insert(...)` or `db.update(...)`.
   For a photo, use `photoForm` in `shared/api/photo.ts` and `save_photo` in `core/photos.py`.
3. Set `VITE_USE_MOCK=false` in `frontend/.env.local` and test.
4. `asset_passport` is the working example to copy.

**Common values**
- Condition: Good (green), Fair (yellow), Poor (orange), Critical (red)
- Asset types: road, tank, drain, building, pond, streetlight

**Roles**

| Role in the app | Database role | Sees | Main job |
| --- | --- | --- | --- |
| Field staff | field | Own panchayat | Inspect, take photos, report problems |
| Panchayat officer | officer | Own panchayat | Check, approve, manage repairs |
| Block officer | officer | Own block | Monitor, step in when needed |
| District officer | officer or admin | Whole district | Monitor, compare, plan budgets |

A district **admin** can also manage user accounts and read the change log. Contractors and the public have no login.

---

## 3. Full workflow

### Main steps

| Step | What happens | Who | Feature |
| --- | --- | --- | --- |
| 1 | Register assets by form or CSV (**New**) | Field staff, officer | Asset map |
| 2 | Approve assets added by field staff | Panchayat officer | Asset map |
| 3 | Split roads into 200 m segments | App | Road segments |
| 4 | Create routine inspection tasks (**New**) | App | Field update |
| 5 | Inspect with a photo and checklist | Field staff | Field update |
| 6 | Suggest road defects from the photo | App, then field staff confirm | Photo-to-report |
| 7 | Score the photo; review doubtful ones | App, officer | Evidence score |
| 8 | Request a repair (**New**) | Field staff | Field update |
| 9 | Check for duplicate work and active warranty | App | Duplicate alerts |
| 10 | Approve or reject the request (**New**) | Panchayat officer | Asset passport |
| 11 | Take "after" photos when the work is finished | Field staff | Field update |
| 12 | Compare photos and close the work | Panchayat officer | Evidence score, Asset passport |
| 13 | Watch the warranty until it ends | App, officer | Warranty watch |

Running all the time: Rain inspections, Repair priority and the Dashboard.

### One repair from start to finish

| Step | Who | Status shown |
| --- | --- | --- |
| 1. Finds a pothole and requests a repair | Field staff | Requested (**New**) |
| 2. Checks for duplicates and warranty | App | Requested |
| 3. Approves and enters the contractor, cost and dates | Panchayat officer | Approved |
| 4. Marks the work as started | Panchayat officer | In progress |
| 5. Takes "after" photos | Field staff | Waiting for check (**New**) |
| 6. Compares photos and closes the work | Panchayat officer | Completed |

If step 3 is refused, the request is **Rejected** with a reason. If step 6 is refused, the work goes back to **In progress** with a reason.

A block officer can approve when the panchayat officer is unavailable.

### What the app never does by itself
- Approve a repair or block a work.
- Send a notice to a contractor.
- Accept an AI result without staff confirming it.
- Call anything fraud.

---

## 4. Member 1: Login, Asset passport, Duplicate alerts, database

### Login and roles (`auth`)

**Purpose:** each user sees only what their role allows.

**Flow**
1. User enters email and password.
2. Supabase Auth checks them and returns a token.
3. The app loads the user's profile (role, panchayat, block).
4. Menus and data are limited to that role.

**Data:** `profiles`, `panchayats`.

**API:** `POST /api/auth/login`, `GET /api/auth/me`

**Done**
- [x] Sign-in with a real account; role and area come from the database.
- [x] Accounts without a role are refused.

**To do**
- [x] Sign-in is renewed when it ends (one hour by default).
- [x] The user's real area is in the header.
- [ ] Help each member add the sign-in check to their routes. Only `/api/auth/me`, Asset passport and Duplicate alerts have it now.

**Done when**
- Wrong passwords are rejected and public sign-up is off.
- A panchayat user cannot read another panchayat's assets, even by calling the API directly.

### Asset passport and work history (`asset-passport`)

**Purpose:** one record holding everything about an asset.

**Flow**
1. Open an asset from the map or list.
2. View details, inspections, photos, works and spending.
3. Link an old register record to the asset.
4. **New:** open a repair request, check its photos and warnings, then approve or reject it with a reason. Approval creates the work.
5. Officers can still add a repair directly.
6. Close the work with an after photo, final cost, completion date and warranty end date.

**Data:** `assets`, `inspections`, `photos`, `works`, `old_records`, `repair_requests` (**New**).

**API:** `GET /api/asset-passport/assets`, `GET /api/asset-passport/assets/{id}`, `POST /api/asset-passport/assets/{id}/repairs`, `POST /api/asset-passport/repairs/{work_id}/close`, `POST /api/asset-passport/assets/{id}/old-records`, `GET /api/asset-passport/requests`, `POST /api/asset-passport/requests/{id}/approve`, `POST /api/asset-passport/requests/{id}/reject`. The full list is in `docs/api.md`.

**Done**
- [x] Asset list and passport from the database.
- [x] Officers can add a repair.

**To do**
- [x] Start, check, close or send back a repair.
- [x] Link and unlink old records.
- [x] Photos and the inspector's name in the passport.
- [x] **New:** repair request list with approve and reject.

**Done when**
- History is shown newest first and total spend is correct.
- Nothing is deleted; assets are marked inactive instead.
- A rejected request shows its reason to the person who raised it.

### Duplicate work alerts (`duplicate-alerts`)

**Purpose:** warn before money is spent twice.

**Flow**
1. An officer enters a proposed work, or field staff send a repair request (**New**).
2. The system searches previous and ongoing works.
3. It flags the same asset or segment, or the same work type within 10 m, in the last 24 months.
4. It also warns if a warranty is still active.
5. The officer sees the warning **before** deciding, and records the reason.

**Tech:** PostGIS `ST_DWithin`, date and type rules.

**Data:** `works` (including decision reason), `assets`.

**API:** `GET /api/duplicate-alerts/warnings`, `POST /api/duplicate-alerts/check`

**To do**
- [x] Ask for the asset and the work type.
- [x] Do the real check in the database. It also runs in Add repair and when approving a request.
- [x] Save the officer's reason.
- [ ] Choose the place on the map.

**Done when**
- A repeated repair raises a warning showing the earlier date and cost.
- A different work type elsewhere raises none.

### Database and shared backend

**Done**
- [x] Tables, access rules, photo storage rules and test script are written.
- [x] Shared helpers to read and add rows as the signed-in user, ready in `main`.

**To do**
- [x] Helper to **change** rows: `db.update(...)`.
- [x] Helpers to upload and open photos: `save_photo` in `core/photos.py` and `db.file_links(...)`.
- [x] A safe way to run daily jobs, for Members 2 and 5. See [Daily jobs](#daily-jobs).
- [ ] Run the jobs every morning on the computer that hosts the backend.
- [x] Database changes for the new workflow, with tests.
- [x] Database functions for the duplicate check, approving requests and staff names. An older database needs `docs/schema_update_2.sql`, run once.
- [ ] Later: the `notices` table.

#### Daily jobs

`python -m app.jobs` in `backend/`, with `.venv` active, runs every job once. It needs `SUPABASE_SERVICE_ROLE_KEY` in `backend/.env`.

To add a job, create `jobs.py` in your backend feature folder. There is no list to edit.

```python
from datetime import date

from app.core.server import ServerDatabase


def run_daily(db: ServerDatabase, today: date) -> str:
    added = 0
    for asset in db.select("assets", select="id", active="is.true", low_lying="is.true"):
        added += db.insert_new("tasks", {
            "asset_id": asset["id"], "kind": "rain", "alert_date": today.isoformat(), "reason": "Heavy rain expected",
        })
    return f"{added} tasks added"
```

- `db` sees **every** panchayat and skips the access rules. Never use `ServerDatabase` in a `router.py` or `service.py`.
- Use `insert_new`, so running the job twice adds nothing twice.
- If one job fails, the others still run.

#### Database changes needed

The first four are in `docs/schema.sql`. A database made before them needs `docs/schema_update_1.sql`, run once. The screens do not use them yet.

| Change | Why | Needed by | Status |
| --- | --- | --- | --- |
| `assets.inspection_every_days` | Routine inspections. Empty means no routine inspections, so the Add asset form must send it | Members 2, 3 | Done |
| `tasks`: new kind `routine`, one open task per asset | Routine inspections | Member 2 | Done |
| `repair_requests` table: asset, inspection, description, severity, status, decision reason, linked work | Field staff cannot add works, so requests need their own table | Members 1, 2 | Done |
| `works`: new status `awaiting_check`, set when an "after" photo is added to a work in progress | Officer checks before closing | Members 1, 2, 4 | Done |
| `notices` table: work, text, status, date sent, reply | Track contractor replies | Member 5 | Later |

---

## 5. Member 2: Field update, Road segments

### Simple field update (`field-update`)

**Purpose:** update an asset's condition in under a minute.

**Flow**
1. The app shows the user's tasks: routine (**New**), warranty and rain.
2. It also lists the nearest assets by GPS.
3. Staff pick one and take a photo with the live camera.
4. The app records location, accuracy and time.
5. For a road, the photo's position chooses the segment and staff can correct it.
6. Staff tick a short checklist and choose the condition.
7. **New:** if there is a defect, staff tap **Request repair**, add a description and severity, and send.
8. For a finished repair, staff take "after" photos.
9. Without a network, the record is saved on the phone and syncs later.

**Checklist examples**

| Type | Items |
| --- | --- |
| Road | potholes, cracks, edge damage |
| Tank | leak, cracks, rust, last cleaned |
| Drain | silt, blockage, broken slab |
| Building | roof, walls, toilet, power |
| Pond | bund damage, silt, weeds, encroachment |
| Streetlight | working, pole damage |

**Routine inspection interval (New)**

| Type | Suggested interval |
| --- | --- |
| Tank | 4 weeks |
| Road | 3 months |
| Drain | 3 months |
| Pond | 3 months |
| Building | 6 months |
| Streetlight | 3 months |

Tank and road come from the project workflow. The others are suggestions to confirm with an officer. Officers can change the interval for any asset.

**Tech:** browser camera and Geolocation, IndexedDB, service worker. Camera and location need HTTPS on a phone.

**Data:** `assets`, `inspections`, `photos`, `tasks`, `repair_requests` (**New**), Supabase Storage.

**API:** `GET /api/field-update/nearby?lat=&lng=`, `GET /api/field-update/forms/{asset_id}`, `POST /api/field-update/updates`, `GET /api/field-update/tasks`, `POST /api/field-update/tasks/{task_id}/finish`, `POST /api/field-update/repair-requests`

**To do**
- [x] Real nearby list, using the `nearby_assets` database function.
- [x] Save an inspection with its checklist.
- [x] Upload the photo with time, position and accuracy.
- [x] Offline saving and sync.
- [x] **New:** task list, including overdue tasks.
- [x] **New:** daily job that creates routine tasks.
- [x] **New:** repair request form.

**Done when**
- An inspection made in flight mode syncs later without duplicates.
- It works on a real phone.
- Each inspection adds a new record and never replaces an old one.
- Running the daily job twice does not create a task twice.

### Road segments (`road-segments`)

**Purpose:** record condition for each part of a road, not the whole road.

**Flow**
1. Choose a road drawn as a line.
2. The app splits it by itself when an officer adds or approves it, every **200 m** (**New**; the first guide said 500 m as an example).
3. The last segment can be shorter. An end under 20 m joins the segment before it. A 1.1 km road gives five segments of 200 m and one of 100 m.
4. Each segment is saved as a road asset whose `parent_id` is the main road.
5. Inspections and works attach to a segment. The position of the inspection photo chooses the segment, and staff can correct it.
6. The map colours each segment by its condition.
7. The road stays **one asset** with one passport. It shows the worst condition of its segments.

**Tech:** PostGIS `ST_LineSubstring`, MapLibre line layers.

**Data:** `assets` (with `parent_id`).

**API:** `GET /api/road-segments/roads`, `POST /api/road-segments/roads/{id}/split`

**To do**
- [x] Split a real road and save the segments.
- [x] Read segments and conditions from the database.
- [x] Find the segment nearest to a GPS position.

**Done when**
- Repairing one segment changes only that segment.
- Splitting the same road twice does not create extra segments.
- Segments are not counted as extra roads on the dashboard.

---

## 6. Member 3: Asset map, 3D map, Dashboard

### Asset map and Add asset (`asset-map`)

**Purpose:** show all assets on one map and register new ones.

**Flow**
1. The map loads assets the user is allowed to see.
2. User filters by type, condition or panchayat.
3. Clicking an asset opens a summary and a link to its passport.
4. **Add asset:** staff stand at the asset, use GPS (or tap the map), choose the type, enter details, add photos (**New**) and save.
5. The app fills in the usual inspection interval. The user can change it (**New**).
6. Roads and drains are drawn as lines, ponds as areas, others as points. A road follows the real road on the map, and can be saved as one asset or as separate assets between junctions.
7. Assets added by field staff stay unverified until an officer approves.
8. **New, CSV upload:** an officer chooses a file, sees which rows are good and which have errors, then saves the good rows.

**Tech:** MapLibre GL JS, GeoJSON, browser Geolocation, PostGIS.

**Data:** `assets` (with `specs`), `assets_geo` view, `panchayats` (optional `boundary`, used to question positions far outside it).

**API:** `GET /api/asset-map/assets?type=&condition=&panchayat=`, `POST /api/asset-map/assets`, `POST /api/asset-map/assets/{id}/verify`, `POST /api/asset-map/import`

**To do**
- [x] Load assets from the database, including those with no condition yet.
- [x] Save a new asset, with line and area drawing.
- [x] Officer approval of unverified assets.
- [x] **New:** inspection interval on the form.
- [x] **New:** sizes on the form and in the CSV file, used by the 3D map.
- [ ] **New:** photos on the form.
- [x] **New:** CSV upload.

**Done when**
- A newly added asset appears in the correct place after refresh.
- Filters work, and points, lines and areas all draw.
- A CSV with a repeated asset ID or missing position shows the row number and the problem.

### 3D asset map (`map-3d`)

**Purpose:** show assets as 3D objects on a tiltable map.

**Flow**
1. User opens the 3D view and tilts or rotates the map.
2. Tanks, buildings, streetlights, ponds, roads and drains appear as realistic 3D objects in real size.
3. The coloured line on the ground shows condition.
4. Clicking an object selects it. Clicking it again opens its passport.

There is no defect marking on models.

**Tech:** MapLibre GL JS 3D layers, Three.js.

**Data:** `assets` only, with height, size and direction in `specs`.

**API:** `GET /api/map-3d/models`

**To do**
- [x] Read models from the database.
- [x] Use each asset's recorded height and size.
- [ ] Test on an ordinary laptop and phone.

**Done when**
- It stays smooth with all sample assets on an ordinary laptop.
- The 2D map remains available on weak devices.

### Officer dashboard (`dashboard`)

**Purpose:** a quick view for each role.

**What each role sees**

| Role | Main content |
| --- | --- |
| Field staff | Own tasks: due, overdue and rain checks |
| Panchayat officer | Waiting requests, doubtful photos, open works, warranties |
| Block officer | Panchayats compared, overdue inspections, delayed works |
| District officer | Blocks compared, spending, top priorities |

**Flow**
1. After login, show counts by asset type and condition.
2. Show alerts: overdue inspections (**New**), repair requests (**New**), doubtful evidence, warranties, rain, duplicates.
3. Show recent inspections, work history and spending.
4. Clicking a figure opens the matching list.

**Tech:** React, simple charts, database queries.

**Data:** all main tables, limited by role.

**API:** `GET /api/dashboard/summary`

**To do**
- [x] Take the role from the signed-in user, not from the address.
- [x] Count from the database.
- [x] **New:** overdue inspections and waiting requests.

**Done when**
- Figures match the database and the list they open.
- Each role sees only its own area.

---

## 7. Member 4: Photo-to-report, Evidence score

Step-by-step guide: [docs/member-4](member-4/README.md).

### AI photo-to-report (`photo-report`)

**Purpose:** turn one road photo into a draft inspection report.

**Flow**
1. Staff photograph a damaged road section.
2. The model marks potholes and cracks and counts them.
3. The app adds road, segment, location, date and past repairs.
4. It suggests a condition.
5. Staff correct and confirm. Only then does it count as a finding.
6. **New:** confirmed findings can be used in a repair request.

**Tech:** YOLO trained on the RDD2022 road damage dataset, FastAPI. Check the YOLO (AGPL-3.0) and dataset licences.

**Data:** `photos`, `ai_results` (the model's `detections` and `suggested`, plus staff `confirmed`, `confirmed_detections` and `notes`).

**API:** `GET /api/photo-report/roads`, `GET /api/photo-report/reports`, `GET /api/photo-report/reports/{id}`, `POST /api/photo-report/drafts`, `POST /api/photo-report/reports/{id}/confirm`

**Limits:** it cannot measure depth, exact size, hidden damage or repair cost. It works for roads only.

**To do**
- [x] Upload a photo and save the report without AI first.
- [ ] Train and test the model, then connect it.
- [x] Mark defects on the photo and let staff correct them.

**Done when**
- Accuracy is measured on photos the model has not seen, and reported honestly.
- If the model fails, staff can still tag defects and save the report.
- Both the model's result and the staff changes are kept.

### Evidence trust score (`evidence-score`)

**Purpose:** flag doubtful photos and verify repairs.

**Flow**
1. Every uploaded photo starts at 100 points.
2. Points are removed for problems.
3. A score of 70 or more is accepted.
4. Lower scores go to an officer to accept or reject, with a reason. **Nobody can review a photo they uploaded**, so another officer must do it.
5. For repairs, before and after photos are shown side by side with a slider. **The officer decides** if the work is good; the app does not.

| Problem | Points removed |
| --- | --- |
| No location | 40 |
| More than 100 m from the asset | 40 |
| Same photo file used before | 40 |

A capture time in the future is always sent for review. Offline uploads are not penalised for being late.

**Tech:** database trigger, PostGIS distance, file hash. Detecting *similar* (not identical) photos would need image hashing, as an extra.

**Data:** `photos` (uploader, score, reasons, review status, review reason, reviewer, work, stage).

**API:** `GET /api/evidence-score/queue`, `GET /api/evidence-score/items/{id}`, `POST /api/evidence-score/items/{id}/review`

**Limits:** location and time can be faked, and a web app cannot detect fake-GPS apps. The score assists review; it does not prove truth.

**To do**
- [ ] Show the real score and reasons from the database.
- [ ] Save the officer's decision.
- [ ] Show real before and after photos.

**Done when**
- A reused photo and a far-away photo are both flagged.
- A rejected or low-score photo does not change the asset's condition.

---

## 8. Member 5: Warranty watch, Rain inspections, Repair priority

### Warranty watch (`warranty-watch`)

**Purpose:** catch defects while the contractor is still liable.

**Flow**
1. A daily check finds warranties ending within 60 days.
2. An inspection task is created.
3. Staff inspect with a photo.
4. If damaged, the app drafts a notice with work details and photos.
5. An officer edits and sends it outside the app.
6. **New:** the officer records the date sent, the contractor's reply and the result.

**Tech:** scheduled backend job, notice template, print to PDF.

**Data:** `works` (warranty end), `photos`, `tasks`, `notices` (**New**). One task per work, ever. A warranty task can be completed only with an inspection that has a photo.

**API:** `GET /api/warranty-watch/warranties`, `GET /api/warranty-watch/warranties/{asset_id}/notice`, `POST /api/warranty-watch/warranties/{asset_id}/inspections`

**To do**
- [ ] List real warranties ending within 60 days.
- [ ] Create the inspection task.
- [ ] Fill the notice with real details, and print it.
- [ ] **New, later:** save the notice and track the reply.

**Done when**
- Expiring works appear without manual searching.
- No duplicate tasks are created on repeated runs.

Confirm real warranty periods and notice procedure with a block engineer.

### Rain-triggered inspections (`rain-inspections`)

**Purpose:** check weak drains, ponds and roads around heavy rain.

**Flow**
1. The backend fetches the rainfall forecast for each panchayat.
2. If it reaches 64.5 mm in 24 hours, an alert is raised.
3. Assets are picked if rated Poor or Critical, flooded before, low-lying, or long unchecked.
4. Staff complete a checklist before the rain.
5. After the rain they record: flooded, blocked, damaged or fine.
6. The result is kept in the asset's history and helps choose assets next time.

**Tech:** Open-Meteo, scheduled job, simple rules.

**Data:** `assets` (`low_lying`), `flood_events`, `tasks` (one per asset per alert date), `inspections`, `panchayats.boundary` (optional; without it, use asset locations for the forecast).

**API:** `GET /api/rain-inspections/simulation`, `POST /api/rain-inspections/inspections`, `GET /api/rain-inspections/forecast` (planned)

**To do**
- [ ] Pick real assets for the simulation.
- [ ] Save the checklist and the after-rain result.
- [ ] Connect the forecast.

**Done when**
- A labelled **Simulate heavy rain** button creates checklists for the demo.
- It is described as inspection planning, not flood prediction.

### Repair priority ranking (`repair-priority`)

**Purpose:** show what to repair first, and why.

**Flow**
1. Take assets rated Fair, Poor or Critical.
2. Give each factor a value from 0 to 100.
3. Combine them with the weights below.
4. Sort and show the reasons.
5. **New:** also show the last repair date and any waiting repair request. These are for information and do not change the score.

| Factor | Weight |
| --- | --- |
| Condition and damage severity | 40% |
| People served | 25% |
| Monsoon risk | 20% |
| Repeat faults | 15% |

Example: 75, 80, 40 and 60 give 30 + 20 + 8 + 9 = **67**.

**Tech:** Python rules, no machine learning.

**Data:** `assets`, `inspections`, `works`, `flood_events`.

**API:** `GET /api/repair-priority/ranking`

**To do**
- [ ] Agree how each factor becomes a value from 0 to 100.
- [ ] Work out the ranking from the database.
- [ ] Show the factor values on the screen.

**Done when**
- Each rank shows its factor values.
- Missing data is shown as missing, not guessed silently.
- The same data always gives the same order.

---

## 9. Build order

| Stage | Member 1 | Member 2 | Member 3 | Member 4 | Member 5 |
| --- | --- | --- | --- | --- | --- |
| **1. Base** | Change-row and photo helpers | Real nearby list | Map from the database | Collect road photos, start training | Agree priority values |
| **2. Core** | Close a repair | Save inspections with photos | Save a new asset | Real scores and review | Real ranking and warranty list |
| **3. Workflow** | Request approval; duplicate check | 200 m segments; routine tasks; repair requests | Officer approval; dashboard numbers | Before and after photos; reports | Warranty and rain tasks |
| **4. Extras** | Old record linking | Offline sync | CSV upload; 3D from the database | Connect the AI model | Forecast; notice tracking |

**Who waits for whom**
- Everyone can read, add and change rows, upload photos and add a daily job now.
- Member 4's real scores need Member 2's photo upload.
- Member 5's tasks appear on Member 2's task list.
- Member 3's dashboard needs data from everyone, so finish it last in stage 3.

---

## 10. Demo path

Test this together:

1. Log in as field staff and add an asset on the map.
2. Log in as a panchayat officer and approve it.
3. As field staff, inspect a road segment with a geotagged photo.
4. Upload a reused photo and show it being flagged.
5. Request a repair (**New**).
6. As the officer, see the duplicate warning, then approve or reject the request.
7. Take an after photo and close the work.
8. Show a warranty alert and draft a notice.
9. Simulate heavy rain.
10. Open the 3D map, the priority list and the dashboard.

## Questions for a real officer

- Who can approve a repair, and is there a cost above which the block must approve?
- Are the inspection intervals right for each asset type?
- What is the usual warranty period, and who signs the notice?
