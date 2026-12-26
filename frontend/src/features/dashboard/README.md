# dashboard

Counts, alerts, expenditure and role-based views.

**Owner:** Member 3

## What is mocked

- Counts and alerts are worked out from the sample assets.
- Monthly expenditure is invented and does not match the sample works.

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
- `VITE_USE_MOCK=false` works for every screen in this feature.
