from datetime import date
from typing import Literal

from app.core.schemas import ApiModel, Asset, Condition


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
    started_on: date
    completed_on: date | None
    cost: int
    contractor: str
    scheme: str


class OldRecord(ApiModel):
    id: str
    title: str
    source: str
    date: date
    linked: bool


class Passport(ApiModel):
    asset: Asset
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
