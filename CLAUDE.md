# Panchayat Infrastructure Digital Twin

Prototype for Rural Development officers and Village Panchayats in Kanniyakumari. Every screen opens with sample data. Feature logic is not implemented; each owner completes their own features. English only, except the Tamil watermark in `shared/components/Watermark.tsx`. No public or citizen access.

## Commands

| Task | Where | Command |
|---|---|---|
| Run the app | `frontend/` | `npm run dev` |
| Type check, lint, build | `frontend/` | `npm run typecheck`, `npm run lint`, `npm run build` |
| Run the API | `backend/`, with `.venv` active | `python -m uvicorn app.main:app --reload` |

Run lint and build before every pull request.

## Collaboration rules

1. A feature never imports from another feature. Share through `frontend/src/shared/` or `backend/app/core/`. Lint enforces this in the frontend.
2. Adding a feature must not require editing a central route list. The frontend loads `features/*/index.ts`; the backend loads `features/*/router.py`.
3. Screens get data only through their feature's `api.ts`. It returns `mock.ts` data now, and calls the backend when `VITE_USE_MOCK=false`. Never import `mock.ts` or `shared/data` from a page or component.
4. You may commit and push to your own feature branches without prior approval from other members. Changes to `shared/`, `core/` or `docs/schema.sql` need team agreement before merging into `main`.
5. No secrets in Git. Add new settings to `.env.example` with an empty value. Anything starting with `VITE_` is visible to every user.
6. Keep each feature's README up to date: what is mocked, data needed, API endpoints, what "done" means, and the owner.

## Owners

| Member | Features |
|---|---|
| Member 1 | auth, asset-passport, duplicate-alerts, database |
| Member 2 | field-update, road-segments |
| Member 3 | asset-map, map-3d, dashboard |
| Member 4 | photo-report, evidence-score |
| Member 5 | warranty-watch, rain-inspections, repair-priority |

Work only inside the features you were asked to change. If a task needs another owner's feature, say so instead of editing it.

## Conventions

- Folder names use hyphens in the frontend (`asset-map`) and underscores in the backend (`asset_map`). The URL is `/api/asset-map`.
- JSON is camelCase. Python uses snake_case; `ApiModel` in `core/schemas.py` converts. Keep `schemas.py` and the types in `api.ts` the same.
- Link between features with `shared/paths.ts`, never by importing a page.
- Dates are ISO `YYYY-MM-DD`. Sample dates are relative to today: use `daysFromToday()`.
- Condition colours (green, yellow, orange, red) mean asset condition only. Always show the word as well: use `ConditionBadge`.
- An action that is not built must say so: use `useNotSaved()`. Remove that call only when the data is really saved.
- Keep the "Sample data" label until a screen shows real data.
- The 3D map shows no defect marking.
- Roles only change what is displayed. Never treat a hidden menu item as security.
- Do not connect Supabase, YOLO or Open-Meteo unless the task asks for it.
