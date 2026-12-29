# Architecture

One repository, split by feature. Each feature owns its screens, data calls and API.

```
frontend/src/
  app/        startup, layout, menu, role gate, automatic route loading
  shared/     components, types, API client, sample data, map container
  features/   one folder per feature
backend/app/
  main.py     loads every feature router
  jobs.py     runs every feature's daily job
  core/       config, shared schemas, sample assets, database and auth placeholders
  features/   one folder per feature
```

## How a feature is found

**Frontend.** `app/registry.ts` reads every `features/*/index.ts` at build time. Each exports a `feature` (type `FeatureModule` in `shared/types`) with its routes, menu item, allowed roles and optional map layers.

**Backend.** `main.py` imports every package in `app/features/` and mounts its `router`. `asset_map` is served at `/api/asset-map`.

**Daily jobs.** `python -m app.jobs` runs `run_daily` from every `features/*/jobs.py`. No web address starts it. Details are in `docs/FEATURES.md`.

## How data reaches a screen

```
page -> feature/api.ts -> shared/api/client.ts -> mock.ts         VITE_USE_MOCK=true
                                               -> FastAPI router  VITE_USE_MOCK=false
```

The setting applies to the whole app. Features that are not connected to the database return one or two example records, and answer `501` to anything that would save.

## Add a feature

1. Create `frontend/src/features/my-feature/` with `index.ts`, `api.ts`, `mock.ts`, `pages/` and `README.md`. Copying `repair-priority` is the quickest start.
2. Create `backend/app/features/my_feature/` with `__init__.py`, `router.py`, `service.py`, `schemas.py` and `README.md`.
3. If other features should link to it, agree a path in `shared/paths.ts` with the team. Otherwise keep the path inside your feature.

No other file needs to change.

## Maps

`shared/map/MapContainer.tsx` is the only place that creates a map. It handles OpenStreetMap tiles and attribution, asset pins, GeoJSON layers and cleanup.

- A feature can offer a layer to the main map through `mapLayers` in its `index.ts`. `road-segments` is the example.
- `map-3d` adds a Three.js layer through `onReady`. Models are placed in metres around a local origin.
- Pins are HTML buttons, which suits about 200 assets. Beyond that, move them to a clustered GeoJSON layer.

**Tile limits.** OpenStreetMap's public tile server suits light development use only. It does not allow bulk downloading for offline use. Choose another tile provider before a pilot.

## Roles

The chosen role is kept in the browser and changes the menu, dashboard and default area. This is display only. Real access control needs Supabase Auth, a check in `core/auth.py` on every router, and row-level security in the database.

**Sign-in mapping.** The database has three roles. `app_role()` in `schema.sql` turns a profile into the app's four:

| App role | Profile in the database |
|---|---|
| Field | `field` |
| Panchayat | `officer` with a panchayat |
| Block | `officer` with a block and no panchayat |
| District | `officer` or `admin` with `district_wide` |

Any other profile gets no app role, and sign-in should refuse it.

**Features and rules.** `docs/FEATURES.md` describes each feature.

**Database tests.** Run `docs/schema.sql` once on a new Supabase project, then `docs/schema_test.sql`. The tests roll back everything they create. A database made before a `docs/schema_update_*.sql` file was added needs that file, run once.

## Planned connections

| Service | Use | Where it will connect |
|---|---|---|
| Supabase PostgreSQL + PostGIS | All records and locations | `core/database.py`, `docs/schema.sql` |
| Supabase Auth | Sign-in and roles | `core/auth.py`, `features/auth` |
| Supabase Storage | Photos and old records | `field_update`, `photo_report`, `asset_passport` |
| YOLO | Road defects in photos | `photo_report/service.py` |
| Open-Meteo | Rain forecast | `rain_inspections/service.py` |
