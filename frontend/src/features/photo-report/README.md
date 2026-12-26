# photo-report

Turns a road photo into a draft report that staff confirm or edit.

**Owner:** Member 4

## What is mocked

- Every photo opens the same sample draft. No photo is uploaded or analysed.
- The road image is a drawing.
- Confirming and editing are not saved.

## Data needed

- `photos`, `photo_reports`, `assets`
- A YOLO model trained on road defects, with a record of its accuracy on local roads

## API endpoints

| Method | Path | Purpose | Now |
|---|---|---|---|
| GET | `/api/photo-report/reports` | All reports | Example |
| GET | `/api/photo-report/reports/{report_id}` | One report | Example |
| POST | `/api/photo-report/drafts` | Photo to draft | 501 |
| POST | `/api/photo-report/reports/{report_id}/confirm` | Confirm the checked report | 501 |

## Done means

- A photo is uploaded, analysed and turned into a draft with the defects marked on it.
- No draft counts as a finding until a staff member confirms it.
- The original draft and the staff changes are both kept.
- A photo with no defect, or that is not a road, gives a clear message.
- `VITE_USE_MOCK=false` works for every screen in this feature.
