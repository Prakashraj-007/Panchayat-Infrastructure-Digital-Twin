# 4. The AI model

**Goal:** a model that marks cracks and potholes on a road photo, with an accuracy you have measured yourself.

Finish [Photo-to-report without AI](3-photo-report.md) before connecting the model. Training can start earlier.

## Licences

Settle this before training.

- **Ultralytics YOLO** is AGPL-3.0 unless you buy an Enterprise licence. This includes models you train with it on your own photos. In short, if people use your app, you must be ready to share its source code. Read [their documentation](https://docs.ultralytics.com/) and agree as a team.
- **RDD2022**, the training photos: read the licence on [its Figshare page](https://figshare.com/articles/dataset/RDD2022_-_The_multi-national_Road_Damage_Dataset_released_through_CRDDC_2022/21431547) and note it in the feature README, with the credit it asks for.

If AGPL is not acceptable, choose a detection model with another licence. The rest of this guide stays the same.

## 1. Collect photos

**Public photos.** RDD2022 has 47,420 road photos from six countries, including India. Start with the India part, about 500 MB, linked from [the project's GitHub page](https://github.com/sekilab/RoadDamageDetector).

| Label | Meaning |
|---|---|
| D00 | Crack along the road |
| D10 | Crack across the road |
| D20 | Net-like (alligator) cracks |
| D40 | Pothole |

**Your own photos.** The public ones were taken from cars, and yours will come from people standing on village roads. So take local photos too. Aim for at least 200, more if you can:

- Different roads, morning and evening, dry and wet.
- **Good roads too**, about a third, so the model learns what is not damage.
- Shadows, patches, manholes, leaves and speed breakers. These confuse models.
- Stand safely off the road. Avoid faces and number plates.

Keep about 100 of your own photos aside as the **final test**. Never train on them. Choose whole roads for this set, not random photos, or the model will be tested on places it already knows.

Label your photos with a free tool that saves in YOLO format, such as Label Studio or CVAT. Draw one tight box per defect. Two people should agree on 20 photos first, so everyone labels the same way.

Keep photos and labels in a shared drive, not in Git.

## 2. Prepare the photos

The public labels are XML files. YOLO needs one text file per photo. This script converts them, and keeps neighbouring photos together so that near-identical ones do not land in both training and checking.

Save it outside the project as `convert.py`. Look inside the download first and correct `SOURCE` if the folders have other names.

```python file=convert.py
"""python convert.py: turns RDD2022 XML labels into YOLO text labels."""
import shutil
import xml.etree.ElementTree as ET
from pathlib import Path

SOURCE = Path("India/train")  # has images/ and annotations/xmls/
TARGET = Path("roads")
KINDS = ["D00", "D10", "D20", "D40"]  # other labels are left out
GROUP = 50  # neighbouring photos stay together; every fifth group is for checking

count = {"train": 0, "val": 0}
for number, image in enumerate(sorted((SOURCE / "images").glob("*.jpg"))):
    root = ET.parse(SOURCE / "annotations" / "xmls" / f"{image.stem}.xml").getroot()
    width, height = (float(root.findtext(f"size/{side}")) for side in ("width", "height"))
    lines = []
    for item in root.iter("object"):
        kind = item.findtext("name")
        if kind not in KINDS:
            continue
        x1, y1, x2, y2 = (float(item.findtext(f"bndbox/{edge}")) for edge in ("xmin", "ymin", "xmax", "ymax"))
        box = ((x1 + x2) / 2 / width, (y1 + y2) / 2 / height, (x2 - x1) / width, (y2 - y1) / height)
        lines.append(" ".join([str(KINDS.index(kind)), *(f"{value:.6f}" for value in box)]))
    part = "val" if number // GROUP % 5 == 4 else "train"
    for folder in ("images", "labels"):
        (TARGET / folder / part).mkdir(parents=True, exist_ok=True)
    shutil.copy(image, TARGET / "images" / part / image.name)
    (TARGET / "labels" / part / f"{image.stem}.txt").write_text("\n".join(lines))
    count[part] += 1
print(count)
```

Then:

1. Add your own training photos to `roads/images/train` and their labels to `roads/labels/train`.
2. Put your final test photos in `roads/images/test` and `roads/labels/test`.
3. Create `roads/data.yaml`:

```yaml
path: /content/roads   # the full path to this folder
train: images/train
val: images/val
test: images/test
names:
  0: D00
  1: D10
  2: D20
  3: D40
```

## 3. Train

Training needs a graphics card. Google Colab offers one: open a notebook, choose a GPU under **Runtime → Change runtime type**, and upload your `roads` folder as a zip through Google Drive.

```bash
pip install ultralytics
yolo detect train model=yolo26n.pt data=/content/roads/data.yaml epochs=3 imgsz=640
```

That short run only proves the setup works. Then train properly with `epochs=100`. `yolo26n` is a small model, which suits a server without a graphics card. If the result is weak, try the next size, `yolo26s.pt`.

The result is `best.pt`, inside the `runs` folder. Copy it to your drive at once, because Colab deletes its files. Write down the date, photos used and settings for every training run.

## 4. Test honestly

Run this once, at the end, on the photos you kept aside:

```bash
yolo detect val model=best.pt data=/content/roads/data.yaml split=test
```

| Number | Meaning |
|---|---|
| Precision | Of the defects it marked, how many were real |
| Recall | Of the real defects, how many it found |
| mAP50 | One overall mark, from 0 to 1 |

Write them in the feature README for each defect type, with how many photos were tested. Also write what it gets wrong, with examples. If you change the model after seeing these results, you need new test photos.

If the numbers are poor, say so and keep the AI off. The feature still works without it. More local photos usually help more than a bigger model.

## 5. Connect it

Two things need the team, because they are in shared files:

- **`backend/app/core/config.py`** and `.env.example`: a setting `photo_model_path: str = ""`, meaning no AI when empty.
- **A separate `backend/requirements-ai.txt`** with `ultralytics`. It is a very large install, so other members should not need it.

Then add `backend/app/features/photo_report/model.py`:

```python
from functools import lru_cache
from io import BytesIO

from app.core.config import settings
from app.features.photo_report.schemas import Defect


@lru_cache  # loading is slow, so do it once
def _model(path: str):
    from ultralytics import YOLO  # only needed when the AI is on

    return YOLO(path)


def look_for_defects(data: bytes) -> list[Defect]:
    if not settings.photo_model_path:
        return []
    from PIL import Image, ImageOps

    image = ImageOps.exif_transpose(Image.open(BytesIO(data))).convert("RGB")  # phones save photos sideways
    result = _model(settings.photo_model_path).predict(image, conf=0.25, verbose=False)[0]
    return [
        Defect(
            kind=result.names[int(box.cls)], confidence=round(float(box.conf), 2),
            box=[min(max(value, 0), 1) for value in box.xywhn[0].tolist()],
        )
        for box in result.boxes
    ]
```

In `service.py`, delete the empty `look_for_defects` and import this one. Nothing else changes: `create_draft` already continues when the AI fails.

Put `best.pt` in a folder outside Git, and set `PHOTO_MODEL_PATH` in `backend/.env` to its full path. Only use a model file you trained yourself, because a `.pt` file from a stranger can run harmful code.

`conf=0.25` decides how sure the model must be. Higher gives fewer false marks but misses more. Choose it with the checking photos (`val`), never with the final test.

## 6. Check it in the app

- [ ] Boxes sit on the defects, also for an upright phone photo.
- [ ] A good road gives no boxes and no suggested condition.
- [ ] A photo that is not a road gives a report that staff can still correct.
- [ ] With an empty `PHOTO_MODEL_PATH`, or a wrong one, a draft is still made.
- [ ] The AI's own result is unchanged after staff correct it.
- [ ] The screen says the marks are a suggestion.
- [ ] You timed one photo on the real server, and it is quick enough.

## What it cannot do

It cannot measure depth, exact size, hidden damage or cost. It works for roads only. Say this in the demo.
