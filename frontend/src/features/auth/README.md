# auth

Login screen. With `VITE_USE_MOCK=true` it is a role picker; with `false` it asks for email and password.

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
| GET | `/api/auth/me` | The signed-in user | Real |

## Not done yet

- Only `/api/auth/me` requires sign-in. Other routers must add `Depends(current_user)`.
- The token is not renewed. When it expires (one hour by default), the user must sign out and in again.
- The area shown in the header is still the sample text in `shared/labels.ts`.

## Done means

- Staff sign in with a real account, and their role comes from `profiles`.
- The role switcher is removed or limited to development.
- `core/auth.py` checks the token, and every router uses it.
- Each user can read only their own area, enforced by the backend and database.
- `VITE_USE_MOCK=false` works for every screen in this feature.

The owner also looks after the database (`core/database.py` and `docs/schema.sql`).
