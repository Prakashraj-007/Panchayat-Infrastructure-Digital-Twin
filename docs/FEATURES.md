# Panchayat Infrastructure Digital Twin: Feature Guide (KKH-25)

A web app for Rural Development officers and Village Panchayats that shows every asset, its condition and its work history. It is in English only, with no public access.

Tables and database rules match `docs/schema.sql`. API paths follow the code: each feature is served under `/api/<feature>`, and `docs/api.md` lists what exists today. Paths marked *planned* are not built yet. Numeric limits are **proposals** to confirm as a team.

## Read this first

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

**Rules for everyone**
- Work only in your own feature folders: `frontend/src/features/<name>` and `backend/app/features/<name>`.
- Never import from another feature. Share through `shared/`.
- Ask the team before changing `shared/`, `core/` or the database schema.
- Never commit `.env`. The secret key never goes in the frontend.
- Work on a branch and open a pull request.

**Common values**
- Condition: Good (green), Fair (yellow), Poor (orange), Critical (red)
- Asset types: road, tank, drain, building, pond, streetlight

**Roles**

| Role in the app | Database role | Sees |
| --- | --- | --- |
| Field staff | field | Own panchayat |
| Panchayat officer | officer | Own panchayat |
| Block officer | officer | Own block |
| District officer | officer or admin | Whole district |

**How the database tells them apart** (`app_role()` in `schema.sql`)
- Field staff: role `field`.
- Panchayat officer: `officer` with a panchayat.
- Block officer: `officer` with a block and no panchayat.
- District officer: `officer` or `admin` with the `district_wide` flag set. Empty panchayat and block fields alone give no access.
- Only an admin with `district_wide` can manage profiles or read the audit log.

**Owners**

| Member | Features |
| --- | --- |
| 1 | Login, Asset passport, Duplicate alerts, database |
| 2 | Field update, Road segments |
| 3 | Asset map, 3D map, Dashboard |
| 4 | Photo-to-report, Evidence score |
| 5 | Warranty watch, Rain inspections, Repair priority |

**Build order:** database and login → assets on the map → field update → evidence score → the rest.

---

## 1. Login and roles (`auth`) · Member 1

**Purpose:** each user sees only what their role allows.

**Flow**
1. User enters email and password.
2. Supabase Auth checks them and returns a token.
3. The app loads the user's profile (role, panchayat, block).
4. Menus and data are limited to that role.

**Tech:** Supabase Auth, Row Level Security, React protected routes.

**Data:** `profiles`, `panchayats`.

**API:** `GET /api/auth/me` (planned)

**Done when**
- Wrong passwords are rejected and public sign-up is off.
- A panchayat user cannot read another panchayat's assets, even by calling the API directly.

---

## 2. Asset map and Add asset (`asset-map`) · Member 3

**Purpose:** show all assets on one map and register new ones.

**Flow**
1. The map loads assets the user is allowed to see.
2. User filters by type, condition or panchayat.
3. Clicking an asset opens a summary and a link to its passport.
4. **Add asset:** staff stand at the asset, use GPS (or tap the map), choose the type, enter details and save.
5. Roads and drains are drawn as lines, ponds as areas, others as points.
6. New assets added by field staff stay unverified until an officer approves.

**Tech:** MapLibre GL JS, GeoJSON, browser Geolocation, PostGIS.

**Data:** `assets` (with `specs`), `assets_geo` view, `panchayats` (optional `boundary`, used to question positions far outside it).

**API:** `GET /api/asset-map/assets?type=&condition=&panchayat=`, `POST /api/asset-map/assets`

**Done when**
- A newly added asset appears in the correct place after refresh.
- Filters work, and points, lines and areas all draw.

---

## 3. Asset passport and work history (`asset-passport`) · Member 1

**Purpose:** one record holding everything about an asset.

**Flow**
1. Open an asset from the map or list.
2. View details, inspections, photos, works and spending.
3. Link an old register record to the asset.
4. Add a repair work: title, type, contractor, cost, dates. Types: construction, repair, maintenance, resurfacing, desilting, painting, electrical, other.
5. Close the work with an after photo and warranty end date.

**Tech:** React tabs, FastAPI, PostgreSQL.

**Data:** `assets`, `inspections`, `photos`, `works`, `old_records` (entries stay unmapped until linked; officers can correct them). Scans go in the private `records` bucket as `<panchayat id>/<file name>`.

**API:** `GET /api/asset-passport/assets/{id}`, `POST /api/asset-passport/assets/{id}/repairs`, `POST /api/asset-passport/repairs/{work_id}/close`, `POST /api/asset-passport/assets/{id}/old-records`

**Done when**
- History is shown newest first and total spend is correct.
- Nothing is deleted; assets are marked inactive instead.

---

## 4. Simple field update (`field-update`) · Member 2

**Purpose:** update an asset's condition in under a minute.

**Flow**
1. The app lists the nearest assets by GPS.
2. Staff pick one and take a photo with the live camera.
3. The app records location, accuracy and time.
4. Staff tick a short checklist and choose the condition.
5. Without a network, the record is saved on the phone.
6. When the network returns, it syncs automatically.

**Checklist examples**

| Type | Items |
| --- | --- |
| Road | potholes, cracks, edge damage |
| Tank | leak, cracks, rust, last cleaned |
| Drain | silt, blockage, broken slab |
| Building | roof, walls, toilet, power |
| Pond | bund damage, silt, weeds, encroachment |
| Streetlight | working, pole damage |

**Tech:** browser camera and Geolocation, IndexedDB, service worker. Camera and location need HTTPS on a phone.

**Data:** `inspections`, `photos`, Supabase Storage.

**API:** `GET /api/field-update/nearby?lat=&lng=` (uses the `nearby_assets` database function), `POST /api/field-update/updates`

**Done when**
- An inspection made in flight mode syncs later without duplicates.
- It works on a real phone.

---

## 5. AI photo-to-report (`photo-report`) · Member 4

**Purpose:** turn one road photo into a draft inspection report.

**Flow**
1. Staff photograph a damaged road section.
2. The model marks potholes and cracks and counts them.
3. The app adds road, segment, location, date and past repairs.
4. It suggests a condition.
5. Staff correct and confirm. Only then is it saved.

**Tech:** YOLO trained on the RDD2022 road damage dataset, FastAPI. Check the YOLO (AGPL-3.0) and dataset licences.

**Data:** `photos`, `ai_results` (the model's `detections` and `suggested`, plus staff `confirmed`, `confirmed_detections` and `notes`). Field staff can correct results only for photos they uploaded.

**API:** `POST /api/photo-report/drafts`, `POST /api/photo-report/reports/{id}/confirm`

**Limits:** it cannot measure depth, exact size, hidden damage or repair cost.

**Done when**
- Accuracy is measured on photos the model has not seen, and reported honestly.
- If the model fails, staff can still tag defects and save the report.

---

## 6. Evidence trust score (`evidence-score`) · Member 4

**Purpose:** flag doubtful photos and verify repairs.

**Flow**
1. Every uploaded photo starts at 100 points.
2. Points are removed for problems.
3. A score of 70 or more is accepted.
4. Lower scores go to an officer to accept or reject, with a reason.
   **Nobody can review a photo they uploaded**, so another officer must do it.
5. For repairs, before and after photos are compared with a slider.

| Problem | Points removed |
| --- | --- |
| No location | 40 |
| More than 100 m from the asset | 40 |
| Same photo file used before | 40 |

A capture time in the future is always sent for review. Offline uploads are not penalised for being late.

**Tech:** database trigger, PostGIS distance, file hash. Detecting *similar* (not identical) photos would need image hashing, as an extra.

**Data:** `photos` (uploader, score, reasons, review status, review reason, reviewer, work, stage).

**API:** `GET /api/evidence-score/queue`, `POST /api/evidence-score/items/{id}/review`

**Limits:** location and time can be faked, and a web app cannot detect fake-GPS apps. The score assists review; it does not prove truth.

**Done when**
- A reused photo and a far-away photo are both flagged.
- A rejected or low-score photo does not change the asset's condition.

---

## 7. 3D asset map (`map-3d`) · Member 3

**Purpose:** show assets as 3D objects on a tiltable map.

**Flow**
1. User opens the 3D view and tilts or rotates the map.
2. Tanks, buildings and streetlights appear as 3D objects; ponds as water with a raised edge.
3. Colour shows condition.
4. Clicking an object opens its passport.

There is no defect marking on models.

**Tech:** MapLibre GL JS 3D layers, Three.js. Build a few simple reusable models.

**Data:** `assets` only, with height, size and direction in `specs`.

**API:** `GET /api/map-3d/models`

**Done when**
- It stays smooth with all sample assets on an ordinary laptop.
- The 2D map remains available on weak devices.

---

## 8. Road segments (`road-segments`) · Member 2

**Purpose:** record condition for each part of a road, not the whole road.

**Flow**
1. Choose a road.
2. Split it into sections, for example every 500 m.
3. Each section is saved as a road asset whose `parent_id` is the main road.
4. Inspections and works attach to a section.
5. The map colours each section by its condition.

**Tech:** PostGIS `ST_LineSubstring`, MapLibre line layers.

**Data:** `assets` (with `parent_id`).

**API:** `GET /api/road-segments/roads`, `POST /api/road-segments/roads/{id}/split` (planned)

**Done when**
- Repairing one section changes only that section.
- Sections are not counted as extra roads on the dashboard.

---

## 9. Duplicate work alerts (`duplicate-alerts`) · Member 1

**Purpose:** warn before money is spent twice.

**Flow**
1. An officer enters a proposed work.
2. The system searches previous and ongoing works.
3. It flags the same asset, or the same work type within 10 m, in the last 24 months.
4. It also warns if a warranty is still active.
5. The officer approves or cancels and records the reason.

**Tech:** PostGIS `ST_DWithin`, date and type rules.

**Data:** `works` (including decision reason), `assets`.

**API:** `POST /api/duplicate-alerts/check`

**Done when**
- A repeated repair raises a warning showing the earlier date and cost.
- A different work type elsewhere raises none. The system never calls anything fraud.

---

## 10. Warranty watch (`warranty-watch`) · Member 5

**Purpose:** catch defects while the contractor is still liable.

**Flow**
1. A daily check finds warranties ending within 60 days.
2. An inspection task is created.
3. Staff inspect with a photo.
4. If damaged, the app drafts a notice with work details and photos.
5. An officer edits and sends it outside the app.

**Tech:** scheduled backend job, notice template, print to PDF.

**Data:** `works` (warranty end), `photos`, `tasks`. One task per work, ever. A warranty task can be completed only with an inspection that has a photo. Notice drafts are not saved.

**API:** `GET /api/warranty-watch/warranties`, `GET /api/warranty-watch/warranties/{asset_id}/notice`, `POST /api/warranty-watch/warranties/{asset_id}/inspections`

**Done when**
- Expiring works appear without manual searching.
- No duplicate tasks are created on repeated runs.

Confirm real warranty periods and notice procedure with a block engineer.

---

## 11. Rain-triggered inspections (`rain-inspections`) · Member 5

**Purpose:** check weak drains, ponds and roads around heavy rain.

**Flow**
1. The backend fetches the rainfall forecast for each panchayat.
2. If it reaches 64.5 mm in 24 hours, an alert is raised.
3. Assets are picked if rated Poor or Critical, flooded before, low-lying, or long unchecked.
4. Staff complete a checklist before the rain.
5. After the rain they record: flooded, blocked, damaged or fine.

**Tech:** Open-Meteo, scheduled job, simple rules.

**Data:** `assets` (`low_lying`), `flood_events`, `tasks` (one per asset per alert date; the checklist inspection is linked before the rain, and `outcome` is recorded after), `panchayats.boundary` (optional; without it, use asset locations for the forecast).

**API:** `GET /api/rain-inspections/simulation`, `POST /api/rain-inspections/inspections`, `GET /api/rain-inspections/forecast` (planned)

**Done when**
- A labelled **Simulate heavy rain** button creates checklists for the demo.
- It is described as inspection planning, not flood prediction.

---

## 12. Repair priority ranking (`repair-priority`) · Member 5

**Purpose:** show what to repair first, and why.

**Flow**
1. Take assets rated Fair, Poor or Critical.
2. Give each factor a value from 0 to 100.
3. Combine them with the weights below.
4. Sort and show the reasons.

| Factor | Weight |
| --- | --- |
| Condition and damage severity | 40% |
| People served | 25% |
| Monsoon risk | 20% |
| Repeat faults | 15% |

Example: 75, 80, 40 and 60 give 30 + 20 + 8 + 9 = **67**.

**Tech:** Python rules, no machine learning.

**Data:** `assets`, `inspections`, `works`.

**API:** `GET /api/repair-priority/ranking`

**Done when**
- Each rank shows its factor values.
- Missing data is shown as missing, not guessed silently.

---

## 13. Officer dashboard (`dashboard`) · Member 3

**Purpose:** a quick view for district, block and panchayat officers.

**Flow**
1. After login, show counts by asset type and condition.
2. Show alerts: doubtful evidence, warranties, rain, duplicates.
3. Show recent inspections, work history and spending.
4. Clicking a figure opens the matching list.

**Tech:** React, simple charts, database queries.

**Data:** all main tables, limited by role.

**API:** `GET /api/dashboard/summary`

**Done when**
- Figures match the database.
- Each role sees only its own area.

---

## Demo path (test this together)

1. Log in as a panchayat officer.
2. Add an asset on the map.
3. Update it with a geotagged photo.
4. Upload a reused photo and show it being flagged.
5. Propose a repeated repair and show the warning.
6. Show a warranty alert and draft a notice.
7. Simulate heavy rain.
8. Open the 3D map and the dashboard.
