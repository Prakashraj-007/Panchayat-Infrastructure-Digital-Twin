# photo-report

Turns a road photo into a draft report that staff confirm or edit.

**Owner:** Member 4

## What is mocked

- With `VITE_USE_MOCK=true`, everything: every photo opens the same sample draft, the road is a drawing and nothing is saved.
- With `false`, photos, drafts and confirmed reports are saved. Only the AI is missing, so a draft starts with no defects. Staff add them by dragging a box on the photo, or by name only.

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
- `VITE_USE_MOCK=false` works for every screen in this feature.
