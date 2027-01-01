# field-update

Tasks, nearest assets, inspections with a photo, and repair requests for field staff. Works without a network.

**Owner:** Member 2

## What is mocked

Nothing with `VITE_USE_MOCK=false`. With sample data, nothing is saved and the distances are fixed.

## How an update is saved

1. The photo is made smaller, and its time and position are read when it is taken (`photoForm`).
2. The update is written to the phone (`outbox.ts`, IndexedDB), then sent: inspection, photo, tasks.
3. It is removed from the phone only when the server has everything. If not, it is sent again when the network returns, every minute while the app is open, or when the app opens.
4. The phone makes the ids, and the server saves each id once. So sending twice is safe.
5. Each user's waiting updates are sent only while that user is signed in.

`copies.ts` keeps the last task list, asset list and their forms, so they open without a network. Opening the app itself without a network needs HTTPS (or localhost), and so do camera position and GPS.

## Data needed

- `assets`, `inspections`, `photos`, `tasks`, `repair_requests`, and the `photos` storage bucket
- Database function `nearby_assets` (`docs/schema.sql`)

## API endpoints

| Method | Path | Purpose | Now |
|---|---|---|---|
| GET | `/api/field-update/nearby?lat=&lng=&limit=` | Assets near the user. A split road is listed once | Real |
| GET | `/api/field-update/tasks` | Open tasks: the user's own and the ones nobody has taken | Real |
| GET | `/api/field-update/forms?ids=&ids=` | Several forms at once, kept on the phone for use without a network | Real |
| GET | `/api/field-update/forms/{asset_id}` | Asset, checklist, road parts and open tasks | Real |
| POST | `/api/field-update/updates` | Save an inspection. The phone makes its `id` | Real |
| POST | `/api/field-update/inspections/{inspection_id}/photos` | Add a photo (form upload, with `photoId`) | Real |
| POST | `/api/field-update/tasks/{task_id}/finish` | Close a task with an inspection | Real |
| POST | `/api/field-update/repair-requests` | Ask for a repair. The phone makes its `id` | Real |

## Daily job

`python -m app.jobs field_update` adds a routine task for each approved asset whose next inspection is due within 7 days. `assets.inspection_every_days` sets the interval. Running it twice adds nothing twice. Nothing starts it automatically yet.

## Done means

- An inspection made in flight mode is sent later, once.
- A road asks which 200 m part was inspected and suggests the nearest one.
- The condition changes only with a photo that the database accepts.
- Still to do: checked on a real phone over HTTPS. Offline map tiles need a source that allows them; OpenStreetMap's public server does not.
