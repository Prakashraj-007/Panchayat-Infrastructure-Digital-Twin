# photo-report

Turns a road photo into a draft report that staff confirm or edit.

**Owner:** Member 4

## What is mocked

- The AI. `look_for_defects` in `service.py` always returns an empty list, so staff add the defects.
- The rule in `suggest` is a proposal. An officer must agree on it.

## Data needed

- `photos`, `ai_results`, `assets`
- A YOLO model trained on road defects, with a record of its accuracy on local roads

## API endpoints

| Method | Path | Purpose | Now |
|---|---|---|---|
| GET | `/api/photo-report/roads` | Roads the user can report on | Works |
| GET | `/api/photo-report/reports` | The newest 50 reports | Works |
| GET | `/api/photo-report/reports/{report_id}` | One report | Works |
| POST | `/api/photo-report/drafts` | Photo to draft | Works, without AI |
| POST | `/api/photo-report/reports/{report_id}/confirm` | Confirm the checked report | Works |

## Done means

- A photo is uploaded, analysed and turned into a draft with the defects marked on it.
- No draft counts as a finding until a staff member confirms it.
- The original draft and the staff changes are both kept.
- A photo with no defect, or that is not a road, gives a clear message.
- `service.py` reads and writes the database, and no longer uses `core/sample.py`.

Screens: `frontend/src/features/photo-report`.
