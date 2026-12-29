# 3. Photo-to-report, without AI

**Goal:** staff photograph a road, get a saved draft, correct it and confirm it. Build this first. Then the feature still works when the AI is missing or wrong.

## How it works

1. Staff choose the road and take a photo.
2. The app saves the photo with its time and place.
3. The app makes a draft. Later the AI fills in the defects. For now the list is empty.
4. Staff add or remove defects, choose the condition and write a note.
5. Staff press **Confirm**. Until then it stays a draft.

## Where it is saved

One photo goes in `photos`. One report goes in `ai_results`, even when no AI is used.

| Column in `ai_results` | Meaning | Who sets it |
|---|---|---|
| `id` | The report's ID | The app |
| `photo_id` | The photo | The app |
| `detections` | What the AI found. Never changes | AI, or `[]` |
| `suggested` | The AI's condition. Never changes | AI, or empty |
| `confirmed_detections` | The defects staff agreed on | Staff |
| `confirmed` | The condition staff chose. Empty means draft | Staff |
| `notes` | Description in words | Staff |

The database refuses changes to `detections` and `suggested`, so the AI's answer and the staff changes are both kept. Only an officer or the person who took the photo can confirm.

### One defect

```json
{ "kind": "D40", "confidence": 0.82, "box": [0.41, 0.63, 0.20, 0.12] }
```

- `kind`: `D00` crack along the road, `D10` crack across the road, `D20` net-like cracks, `D40` pothole.
- `box`: centre x, centre y, width and height, each from 0 to 1. This works at any screen size.
- A defect added by staff has `confidence` set to `null` and may have `box` set to `null`.

## What changes in the shape

The sample report has `defect`, `position` and `description` as separate text. The database has no place for them.

| Now | Use instead |
|---|---|
| `defect` | Text made from the defect list, for example "2 potholes, 1 crack" |
| `position` | The road or segment name |
| `description` | `notes` |
| `severity` | `condition`: the confirmed one, or the suggested one, or empty |

## Step 1: Backend shapes

Replace `backend/app/features/photo_report/schemas.py`:

```python file=photo_report/schemas.py
from datetime import date
from typing import Annotated, Literal

from pydantic import Field

from app.core.schemas import ApiModel, Condition

Share = Annotated[float, Field(ge=0, le=1)]


class Defect(ApiModel):
    kind: Literal["D00", "D10", "D20", "D40"]
    confidence: Share | None = None  # empty when staff added it
    box: tuple[Share, Share, Share, Share] | None = None  # centre x, centre y, width, height


class Road(ApiModel):
    id: str
    name: str


class Report(ApiModel):
    id: str
    asset_id: str
    road: str
    taken_on: date
    photo_url: str | None
    found: list[Defect]  # what the AI found
    suggested: Condition | None
    defects: list[Defect]  # confirmed by staff, or the AI's while it is a draft
    condition: Condition | None
    notes: str
    status: Literal["draft", "confirmed"]


class NewReport(ApiModel):
    id: str


class Confirmation(ApiModel):
    defects: list[Defect] = Field(max_length=100)
    condition: Condition
    notes: str = Field(default="", max_length=2000)
```

## Step 2: Backend work

Replace `service.py`:

```python file=photo_report/service.py
from datetime import datetime, timedelta, timezone
from uuid import uuid4

from fastapi import HTTPException, UploadFile

from app.core.database import Database
from app.core.errors import not_found
from app.core.photos import save_photo
from app.core.schemas import Saved
from app.features.photo_report.schemas import Confirmation, Defect, NewReport, Report, Road

INDIA = timezone(timedelta(hours=5, minutes=30))
COLUMNS = "*,photos(path,captured_at,assets(code,name))"


def list_roads(db: Database) -> list[Road]:
    rows = db.select("assets", select="code,name", type="eq.road", active="is.true", order="name")
    return [Road(id=r["code"], name=r["name"]) for r in rows]


def _reports(db: Database, rows: list[dict]) -> list[Report]:
    links = db.file_links("photos", [r["photos"]["path"] for r in rows])
    return [
        Report(
            id=r["id"], asset_id=r["photos"]["assets"]["code"], road=r["photos"]["assets"]["name"],
            taken_on=datetime.fromisoformat(r["photos"]["captured_at"]).astimezone(INDIA).date(),
            photo_url=links.get(r["photos"]["path"]), found=r["detections"], suggested=r["suggested"],
            defects=r["detections"] if r["confirmed"] is None else r["confirmed_detections"] or [],
            condition=r["confirmed"] or r["suggested"], notes=r["notes"] or "",
            status="draft" if r["confirmed"] is None else "confirmed",
        )
        for r in rows
    ]


def list_reports(db: Database) -> list[Report]:
    return _reports(db, db.select("ai_results", select=COLUMNS, order="created_at.desc", limit="50"))


def get_report(db: Database, report_id: str) -> Report:
    rows = db.select("ai_results", select=COLUMNS, id=f"eq.{report_id}")
    if not rows:
        not_found("this report")
    return _reports(db, rows)[0]


def look_for_defects(data: bytes) -> list[Defect]:
    """The AI goes here later. See 4-ai-model.md."""
    return []


def suggest(defects: list[Defect]) -> str | None:
    """A proposal to confirm with an officer. Nothing found means no suggestion, not "good"."""
    potholes = sum(d.kind == "D40" for d in defects)
    cracks = len(defects) - potholes
    if potholes >= 3:
        return "critical"
    if potholes or cracks >= 3:
        return "poor"
    return "fair" if cracks else None


def create_draft(
    db: Database, road_id: str, file: UploadFile, captured_at: datetime,
    lat: float | None, lng: float | None, accuracy_m: float | None,
) -> NewReport:
    roads = db.select("assets", select="id", code=f"eq.{road_id}", type="eq.road")
    if not roads:
        not_found(f"road {road_id}")
    photo_id = save_photo(db, roads[0]["id"], file, captured_at, lat, lng, accuracy_m)
    file.file.seek(0)  # save_photo has read the file to its end
    try:
        found = look_for_defects(file.file.read())
    except Exception as error:  # the AI must never stop staff from making a report
        print(f"The defect model failed: {error}")
        found = []
    report_id = str(uuid4())
    db.insert("ai_results", {
        "id": report_id, "photo_id": photo_id,
        "detections": [d.model_dump() for d in found], "suggested": suggest(found),
    })
    return NewReport(id=report_id)


def confirm_report(db: Database, report_id: str, checked: Confirmation) -> Saved:
    get_report(db, report_id)
    changed = db.update(
        "ai_results",
        {
            "confirmed": checked.condition, "notes": checked.notes.strip() or None,
            "confirmed_detections": [d.model_dump() for d in checked.defects],
        },
        id=f"eq.{report_id}", confirmed="is.null",
    )
    if not changed:
        raise HTTPException(409, "Already confirmed, or only an officer or the person who took the photo can confirm it.")
    return Saved(saved=True)
```

## Step 3: Backend addresses

Replace `router.py`:

```python file=photo_report/router.py
from datetime import datetime
from uuid import UUID

from fastapi import APIRouter, Depends, File, Form, UploadFile

from app.core.database import Database, get_db
from app.core.schemas import Saved
from app.features.photo_report import service
from app.features.photo_report.schemas import Confirmation, NewReport, Report, Road

router = APIRouter()


@router.get("/roads")
def get_roads(db: Database = Depends(get_db)) -> list[Road]:
    return service.list_roads(db)


@router.get("/reports")
def get_reports(db: Database = Depends(get_db)) -> list[Report]:
    return service.list_reports(db)


@router.get("/reports/{report_id}")
def get_report(report_id: UUID, db: Database = Depends(get_db)) -> Report:
    return service.get_report(db, str(report_id))


@router.post("/drafts")
def post_draft(
    file: UploadFile = File(),
    road_id: str = Form(alias="roadId"),
    captured_at: datetime = Form(alias="capturedAt"),
    lat: float | None = Form(default=None, ge=-90, le=90),
    lng: float | None = Form(default=None, ge=-180, le=180),
    accuracy_m: float | None = Form(default=None, alias="accuracyM", ge=0),
    db: Database = Depends(get_db),
) -> NewReport:
    return service.create_draft(db, road_id, file, captured_at, lat, lng, accuracy_m)


@router.post("/reports/{report_id}/confirm")
def post_confirm(report_id: UUID, checked: Confirmation, db: Database = Depends(get_db)) -> Saved:
    return service.confirm_report(db, str(report_id), checked)
```

## Step 4: Screens

1. **`api.ts`**: change the types to match `schemas.py`, and add `getRoads`. `createDraft` must send the photo:

   ```ts
   export const createDraft = async (roadId: string, file: File) =>
     api.post<{ id: string }>('/photo-report/drafts', await photoForm(file, { roadId }), () => ({ id: mock.reports[0].id }))
   ```

   Import `photoForm` from `@/shared/api/photo`.
2. **`mock.ts`**: change the sample reports to the same shape.
3. **`PhotoReportPage.tsx`**:
   - Add a required "Road" list from `getRoads`.
   - Keep the chosen file: `<PhotoPicker onPick={setFile} hint="Uploaded when you make the draft" … />`.
   - Turn the button off until a road and a photo are chosen, and while it is sending.
4. **`ReportList.tsx`**: a draft may have no condition yet. Show "Not decided" in place of the badge.
5. **`ReviewDraftPage.tsx`**:
   - Show the real photo with a box over each defect.
   - List the defects. Each has a **Remove** button. Below, let staff add one by type.
   - Make the condition a required choice, with nothing chosen when there is no suggestion.
   - On **Confirm**, send `{ defects, condition, notes }`. Go back to the list only when `saved` is true.

### Drawing a box

Put the photo and boxes in one `relative` element. Show the photo at its full shape (`w-full h-auto`), because cropping it would move the boxes.

```tsx
{defects.map((d, i) => d.box && (
  <span
    key={i}
    className="absolute border-2 border-white outline-2 outline-ink"
    style={{
      left: `${(d.box[0] - d.box[2] / 2) * 100}%`,
      top: `${(d.box[1] - d.box[3] / 2) * 100}%`,
      width: `${d.box[2] * 100}%`,
      height: `${d.box[3] * 100}%`,
    }}
  />
))}
```

Do not use green, yellow, orange or red for boxes. Those colours mean asset condition only.

## Step 5: Test it

- [ ] A photo becomes a draft, and it is still there after a refresh.
- [ ] A PDF renamed to `.jpg` is refused with a clear message.
- [ ] Confirming saves the defects, condition and note.
- [ ] Confirming twice is refused.
- [ ] One field worker cannot confirm another's report. An officer can.
- [ ] A user from another panchayat cannot see the report.
- [ ] It works on a phone.

## Good to know

- **The road's condition does not change** when a report is confirmed. Only an inspection with an accepted photo changes it. If the team wants that, plan it with Member 2: a photo's inspection can only be set when the photo is saved.
- The photo also gets a trust score, so a doubtful one appears in your Evidence review list.
- Using a confirmed report in a repair request needs Member 2's request form.

Next: [The AI model](4-ai-model.md)
