import datetime as dt
from datetime import date
from typing import Literal

from app.core.schemas import ApiModel, Asset, Condition


class PassportAsset(Asset):
    """An asset from the database, where some facts may not be recorded yet."""

    condition: Condition | None
    built_on: date | None
    last_inspected_on: date | None
    contractor: str | None
    cost: int | None


class Inspection(ApiModel):
    id: str
    asset_id: str
    date: date
    inspector: str
    condition: Condition
    notes: str


class Work(ApiModel):
    id: str
    asset_id: str
    title: str
    kind: Literal[
        "construction", "repair", "maintenance", "resurfacing", "desilting", "painting", "electrical", "other"
    ]
    status: Literal["open", "completed"]
    started_on: date | None
    completed_on: date | None
    cost: int | None
    contractor: str | None
    scheme: str | None


class OldRecord(ApiModel):
    id: str
    title: str
    source: str
    date: dt.date | None
    linked: bool


class Passport(ApiModel):
    asset: PassportAsset
    inspections: list[Inspection]
    works: list[Work]
    old_records: list[OldRecord]


class NewRepair(ApiModel):
    title: str
    kind: Literal[
        "construction", "repair", "maintenance", "resurfacing", "desilting", "painting", "electrical", "other"
    ]
    started_on: date
    cost: int
    contractor: str


class OldRecordLink(ApiModel):
    record_id: str
