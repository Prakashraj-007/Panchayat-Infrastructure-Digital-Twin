# Member 4: start here

You own two features:

| Feature | What it does | Folders |
|---|---|---|
| **Evidence score** | Officers check doubtful photos | `frontend/src/features/evidence-score`, `backend/app/features/evidence_score` |
| **Photo-to-report** | Turns a road photo into a draft report that staff confirm | `frontend/src/features/photo-report`, `backend/app/features/photo_report` |

Both have screens with sample data. Your job is to make them real.

## Read in this order

1. [Set up your computer](1-setup.md)
2. [Evidence score](2-evidence-score.md)
3. [Photo-to-report, without AI](3-photo-report.md)
4. [The AI model](4-ai-model.md)

## Order of work

Do Evidence score first. It is the smallest, and photos with real scores can already be made in the app.

| Step | Work | Needs |
|---|---|---|
| 1 | Set up, and sign in to the real app | Keys and an account from Member 1 |
| 2 | Evidence score: list, one photo, decision | Step 1 |
| 3 | Evidence score: real before and after photos | Step 2 |
| 4 | Photo-to-report without AI | Step 1 |
| 5 | Train and test the model | Can run beside steps 2 to 4 |
| 6 | Connect the model | Steps 4 and 5 |

Start collecting road photos on day one, because it takes the longest. See [The AI model](4-ai-model.md#1-collect-photos).

## Ready for you to use

| Need | Use |
|---|---|
| Read, add or change rows | `db.select`, `db.insert`, `db.update` in `backend/app/core/database.py` |
| Save a photo | `save_photo` in `backend/app/core/photos.py` |
| Show a private photo | `db.file_links("photos", paths)`. Links work for one hour |
| Send a photo from a screen | `photoForm` in `frontend/src/shared/api/photo.ts` |
| Choose a photo | `PhotoPicker` in `frontend/src/shared/components` |
| A clear refusal for field staff | `officers_only` in `backend/app/core/auth.py` |
| A working example of all of these | The `asset-passport` feature |

The database tables you need, `photos` and `ai_results`, already exist. You should not need a database change.

## Rules that matter most for you

- Change only your own four folders. For anything in `shared/`, `core/` or `docs/schema.sql`, ask the team.
- Never import from another feature. Copy the idea, not the import.
- The database gives the score. Never work out a score in the app.
- The AI only suggests. Nothing counts until a person confirms it.
- Never put keys, passwords, training photos or model files in Git.
- Keep the "Sample data" label and `useNotSaved()` until the action really saves.

All team rules are in [CLAUDE.md](../../CLAUDE.md).

## Decide with the team first

| Question | Ask | Why |
|---|---|---|
| Which AI licence do we accept? | Everyone | Ultralytics YOLO is AGPL-3.0. See [licences](4-ai-model.md#licences) |
| Should a confirmed report change the road's condition? | Member 2 | Now it does not. Only an inspection with an accepted photo does |
| Which defect counts mean Poor or Critical? | A real officer | The numbers in the guide are only a proposal |

## Finished when

- [ ] A reused photo and a photo without a location both appear in the review list.
- [ ] An officer can accept or reject a photo with a reason, but not their own photo.
- [ ] Real before and after photos show in the slider.
- [ ] A road photo becomes a saved draft, even when the AI is off or fails.
- [ ] The AI's result and the staff changes are both kept.
- [ ] The model's accuracy is measured on photos it has never seen, and written down.
- [ ] `npm run lint` and `npm run build` pass.
- [ ] Both feature READMEs, `docs/api.md` and section 1 of `docs/FEATURES.md` are updated.
