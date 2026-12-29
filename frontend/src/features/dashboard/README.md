# dashboard

Counts, alerts, expenditure and role-based views.

**Owner:** Member 3

## What is mocked

- With sample data, counts come from the sample assets and spending is invented.
- Cost of completed works stands in for expenditure, because the database has no payment records.
- Tasks and doubtful photos stay at 0 until Members 2, 4 and 5 save them. Late works are not shown, because works have no planned end date.

## Data needed

- `assets`, `panchayats`, `inspections`, `works`, `tasks`, `photos`, `repair_requests`
- Database function `open_work_overlaps`
- Dated payment records for expenditure

## API endpoints

| Method | Path | Purpose | Now |
|---|---|---|---|
| GET | `/api/dashboard/summary` | Everything on the dashboard, for the signed-in user | Real |
| GET | `/api/dashboard/lists/{kind}` | The records behind one number | Real |

## Done means

- All numbers come from the database for the signed-in user's area.
- The role comes from the user's account, not from the address.
- Each number matches the list it links to.
- Expenditure matches the department's records.
- `VITE_USE_MOCK=false` works for every screen in this feature.
