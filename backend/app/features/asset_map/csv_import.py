"""Adds many assets from one CSV file. A row with a problem is reported and never saved."""

import csv
import io
import re
from typing import get_args

from fastapi import HTTPException, UploadFile

from app.core.auth import officers_only
from app.core.database import Database
from app.core.schemas import AssetType
from app.features.asset_map.schemas import LAT_RANGE, LNG_RANGE, ImportResult, ImportRow
from app.features.asset_map.service import list_panchayats, new_code
from app.features.asset_map.sizes import HEADINGS, SIZES, to_specs

REQUIRED = ["name", "type", "panchayat", "latitude", "longitude"]
OPTIONAL = ["asset_id", "block", "end_latitude", "end_longitude", "inspection_every_days", *HEADINGS]
MAX_BYTES, MAX_ROWS = 1_000_000, 1000


def _read(file: UploadFile) -> list[tuple[int, dict[str, str]]]:
    data = file.file.read(MAX_BYTES + 1)
    if len(data) > MAX_BYTES:
        raise HTTPException(400, "This file is too large. Use at most 1 MB.")
    if b"\0" in data:
        raise HTTPException(400, "This is not a CSV file. In Excel, use Save as and choose CSV.")
    try:
        text = data.decode("utf-8-sig")
    except UnicodeDecodeError:
        text = data.decode("cp1252", errors="replace")  # older Excel files
    try:
        lines = list(csv.reader(io.StringIO(text, newline="")))
    except csv.Error as error:
        raise HTTPException(400, "This file could not be read as CSV.") from error
    heads = [h.strip().lower().replace(" ", "_") for h in lines[0]] if lines else []
    missing = [h for h in REQUIRED if h not in heads]
    if missing:
        raise HTTPException(400, f"The first row must have these headings: {', '.join(missing)}.")
    rows = [
        (number, {**dict.fromkeys(OPTIONAL, ""), **dict(zip(heads, (c.strip() for c in cells + [""] * len(heads))))})
        for number, cells in enumerate(lines[1:], start=2)
        if any(c.strip() for c in cells)
    ]
    if not rows:
        raise HTTPException(400, "The file has no assets under the headings.")
    if len(rows) > MAX_ROWS:
        raise HTTPException(400, f"Add at most {MAX_ROWS} assets at a time.")
    return rows


def _point(lat: str, lng: str, what: str, problems: list[str]) -> str:
    try:
        y, x = float(lat), float(lng)
    except ValueError:
        problems.append(f"{what} latitude and longitude must be numbers.".strip().capitalize())
        return ""
    if not (LAT_RANGE[0] <= y <= LAT_RANGE[1] and LNG_RANGE[0] <= x <= LNG_RANGE[1]):
        swapped = LAT_RANGE[0] <= x <= LAT_RANGE[1] and LNG_RANGE[0] <= y <= LNG_RANGE[1]
        problems.append("Latitude and longitude are swapped." if swapped else f"The {what} position is outside the district.".replace("  ", " "))
    return f"{x:.7f} {y:.7f}"


def _geometry(row: dict[str, str], kind: str, problems: list[str]) -> str:
    if not row["latitude"] or not row["longitude"]:
        problems.append("Latitude and longitude are needed.")
        return ""
    start = _point(row["latitude"], row["longitude"], "", problems)
    if not row["end_latitude"] and not row["end_longitude"]:
        return f"SRID=4326;POINT({start})"
    if kind not in ("road", "drain"):
        problems.append("Only a road or drain can have an end position.")
        return ""
    end = _point(row["end_latitude"], row["end_longitude"], "end", problems)
    if start and start == end:
        problems.append("The start and end are the same place.")
    return f"SRID=4326;LINESTRING({start}, {end})"


def _specs(row: dict[str, str], kind: str, problems: list[str]) -> dict[str, str]:
    if kind not in SIZES:
        return {}
    sizes = {}
    for heading in HEADINGS:
        text = row[heading].replace(",", "")
        if text and not re.fullmatch(r"[0-9]*\.?[0-9]+", text):
            problems.append(f"{heading} must be a number, without the unit.")
        elif text:
            sizes[heading] = float(text)
    specs, wrong = to_specs(kind, sizes)
    problems.extend(wrong)
    return specs


def import_assets(db: Database, file: UploadFile, save: bool) -> ImportResult:
    officers_only(db.user, "add assets from a file")
    rows = _read(file)
    panchayats = list_panchayats(db)
    existing = db.select_every("assets", select="id,code,name,type,panchayat_id,active", order="id")
    codes = {a["code"].upper() for a in existing}
    names = {(a["name"].strip().lower(), a["type"], a["panchayat_id"]) for a in existing if a["active"]}
    seen_codes: dict[str, int] = {}
    seen_names: dict[tuple, int] = {}
    checked, good = [], []
    for number, row in rows:
        problems: list[str] = []
        name, kind, code = row["name"], row["type"].lower(), row["asset_id"].upper()
        if not name:
            problems.append("The name is missing.")
        elif len(name) > 200:
            problems.append("The name is too long.")
        if kind not in get_args(AssetType):
            problems.append(f"The type must be one of: {', '.join(get_args(AssetType))}.")
        places = [
            p for p in panchayats
            if p.name.lower() == row["panchayat"].lower() and row["block"].lower() in ("", p.block.lower())
        ]
        if not row["panchayat"]:
            problems.append("The panchayat is missing.")
        elif not places:
            problems.append("This panchayat was not found in your area. Check the spelling.")
        elif len(places) > 1:
            problems.append("Two blocks have a panchayat with this name. Fill in the block.")
        geometry = _geometry(row, kind, problems)
        specs = _specs(row, kind, problems)
        every = row["inspection_every_days"]
        if every and not (re.fullmatch(r"[0-9]{1,4}", every) and 1 <= int(every) <= 3650):
            problems.append("Inspection days must be a whole number from 1 to 3650.")
        if code:
            if not re.fullmatch(r"[A-Z0-9-]{3,40}", code):
                problems.append("The asset ID can only have letters, numbers and hyphens.")
            elif code in codes:
                problems.append(f"The asset ID {code} is already used.")
            elif code in seen_codes:
                problems.append(f"The asset ID {code} is repeated. It is also in row {seen_codes[code]}.")
            seen_codes.setdefault(code, number)
        if name and len(places) == 1:
            same = (name.lower(), kind, places[0].id)
            if same in names:
                problems.append("This panchayat already has this type of asset with the same name.")
            elif same in seen_names:
                problems.append(f"The same asset is also in row {seen_names[same]}.")
            seen_names.setdefault(same, number)
        checked.append(ImportRow(row=number, name=name, problems=problems))
        if not problems:
            good.append({
                "code": code or new_code(places[0].name, kind), "type": kind, "name": name,
                "panchayat_id": places[0].id, "geometry": geometry,
                "inspection_every_days": int(every) if every else None, "verified": True, "specs": specs,
            })
    if save:
        if not good:
            raise HTTPException(400, "No row can be saved. Correct the file first.")
        try:
            db.insert("assets", good)
        except HTTPException as error:
            if error.status_code != 400:
                raise
            raise HTTPException(
                400, "Nothing was saved. An asset ID in this file may already be used outside your area."
            ) from error
    return ImportResult(rows=checked, saved=len(good) if save else 0)
