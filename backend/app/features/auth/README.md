# auth

Login screen with a role switcher.

**Owner:** Member 1

## What is mocked

- `service.py` returns fixed example records. "501" endpoints save nothing.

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
- `service.py` reads and writes the database, and no longer uses `core/sample.py`.

Screens: `frontend/src/features/auth`.
