# dashboard

Counts, alerts, expenditure and role-based views.

**Owner:** Member 3

## What is mocked

- `service.py` returns fixed example records. "501" endpoints save nothing.

## Data needed

- `assets`, `works`, `panchayats`, `blocks`
- Dated payment records for expenditure

## API endpoints

| Method | Path | Purpose | Now |
|---|---|---|---|
| GET | `/api/dashboard/summary?role={role}` | Everything on the dashboard | Example |

## Done means

- All numbers come from the database for the signed-in user's area.
- The role comes from the user's account, not from the address.
- Each number matches the list it links to.
- Expenditure matches the department's records.
- `service.py` reads and writes the database, and no longer uses `core/sample.py`.

Screens: `frontend/src/features/dashboard`.
