# auth

Login screen with a role switcher.

**Owner:** Member 1

## What is mocked

- The four roles and their descriptions.
- Sign-in: the chosen role is stored in the browser and no password is checked.

## Data needed

- Supabase Auth users
- `profiles`: role, block and panchayat of each user

## API endpoints

| Method | Path | Purpose | Now |
|---|---|---|---|
| GET | `/api/auth/roles` | Roles to choose from | Example |
| POST | `/api/auth/login` | Sign in | 501 |

## Done means

- Staff sign in with a real account, and their role comes from `profiles`.
- The role switcher is removed or limited to development.
- `core/auth.py` checks the token, and every router uses it.
- Each user can read only their own area, enforced by the backend and database.
- `VITE_USE_MOCK=false` works for every screen in this feature.

The owner also looks after the database (`core/database.py` and `docs/schema.sql`).
