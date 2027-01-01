"""Saves a photo: the file goes to private storage and its facts to the `photos` table.

The database gives the trust score. Read the form with `UploadFile = File()` and `Form()`;
`post_photo` in asset_passport/router.py is the example.
"""

from datetime import datetime
from hashlib import sha256
from typing import Literal
from uuid import uuid4

from fastapi import HTTPException, UploadFile

from app.core.database import Database

MAX_BYTES = 10 * 1024 * 1024  # the same limit as the storage bucket


def _kind(data: bytes) -> tuple[str, str]:
    """File ending and type, from the content. The name and type sent by the browser are not trusted."""
    if data.startswith(b"\xff\xd8\xff"):
        return "jpg", "image/jpeg"
    if data.startswith(b"\x89PNG\r\n\x1a\n"):
        return "png", "image/png"
    if data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return "webp", "image/webp"
    raise HTTPException(400, "Choose a JPEG, PNG or WebP photo.")


def save_photo(
    db: Database,
    asset_uuid: str,
    file: UploadFile,
    captured_at: datetime,
    lat: float | None = None,
    lng: float | None = None,
    accuracy_m: float | None = None,
    inspection_id: str | None = None,
    work_id: str | None = None,
    stage: Literal["before", "during", "after"] | None = None,
    photo_id: str | None = None,
) -> str:
    """`asset_uuid` is the asset's database id, not its code. Returns the id of the new photo.

    Give `photo_id` when the phone made the id. The file still gets its own name, so that a second
    try works after the file was stored but its row was not.
    """
    if captured_at.tzinfo is None:
        raise HTTPException(400, "The photo time needs a time zone.")
    data = file.file.read(MAX_BYTES + 1)
    if len(data) > MAX_BYTES:
        raise HTTPException(413, "The photo is larger than 10 MB.")
    ending, content_type = _kind(data)
    photo_id = photo_id or str(uuid4())
    path = f"{asset_uuid}/{uuid4()}.{ending}"
    db.upload("photos", path, data, content_type)
    db.insert("photos", {
        "id": photo_id, "asset_id": asset_uuid, "inspection_id": inspection_id, "work_id": work_id,
        "stage": stage, "path": path, "lat": lat, "lng": lng, "accuracy_m": accuracy_m,
        "captured_at": captured_at.isoformat(), "file_hash": sha256(data).hexdigest(),
    })
    return photo_id
