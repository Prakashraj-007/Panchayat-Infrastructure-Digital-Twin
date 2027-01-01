# auth

Login screen. With `VITE_USE_MOCK=true` it is a role picker; with `false` it asks for email and password.

The background is artwork of Kanniyakumari, chosen by Indian time: sunrise, day, sunset or night (`shared/scenes/scenes.ts`, also used by the dashboard). The landmarks and sea come from a public domain photo (Wikimedia Commons, `Cape Comorin, South India.jpg`) and the boats from a CC0 photo (`Fishermen in sea.jpg`), so no credit is needed on the page. The sky, light, beach, palms and glass bridge are computer-made.

**Owner:** Member 1

## What is mocked

- Sample mode only: the role picker, which checks no password.

## Data needed

- Supabase Auth users (public sign-up off)
- `profiles`: role, block and panchayat of each user

## API endpoints

| Method | Path | Purpose | Now |
|---|---|---|---|
| GET | `/api/auth/roles` | Roles to choose from | Example |
| POST | `/api/auth/login` | Sign in | Real |
| POST | `/api/auth/renew` | New tokens before the user must sign in again | Real |
| GET | `/api/auth/me` | The signed-in user | Real |

## Not done yet

- Only asset-passport, duplicate-alerts and `/api/auth/me` require sign-in. Other routers must add `Depends(current_user)`.

## Done means

- Staff sign in with a real account, and their role comes from `profiles`.
- The role switcher is removed or limited to development.
- `core/auth.py` checks the token, and every router uses it.
- Each user can read only their own area, enforced by the backend and database.
- `VITE_USE_MOCK=false` works for every screen in this feature.

The owner also looks after the database (`core/database.py` and `docs/schema.sql`).
