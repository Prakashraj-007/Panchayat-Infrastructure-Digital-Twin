# warranty-watch

Expiring warranties, inspections and a notice draft.

**Owner:** Member 5

## What is mocked

- Warranties come from the sample assets, with dates relative to today.
- Planning an inspection does nothing, and drafts are not saved. No notice can be sent.
- The notice wording is a sample, not approved text.

## Data needed

- `works.warranty_end`, `tasks`, `inspections`, `photos`. Notice drafts are not saved.
- Notice wording approved by the department

## API endpoints

| Method | Path | Purpose | Now |
|---|---|---|---|
| GET | `/api/warranty-watch/warranties` | Warranties ending soon | Example |
| GET | `/api/warranty-watch/warranties/{asset_id}/notice` | Notice draft | Example |
| POST | `/api/warranty-watch/warranties/{asset_id}/inspections` | Plan an inspection | 501 |

## Done means

- The list shows every warranty that ends within 60 days, with no duplicate tasks.
- A planned inspection reaches the field staff.
- Drafts use approved wording and facts from the latest inspection.
- An officer checks and issues each notice. The app never sends one by itself.
- `VITE_USE_MOCK=false` works for every screen in this feature.
