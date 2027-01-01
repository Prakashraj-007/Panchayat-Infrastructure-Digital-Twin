import datetime as dt
from datetime import date
from typing import Literal
from uuid import UUID

from pydantic import Field

from app.core.schemas import ApiModel, Asset, AssetType, Condition, WorkKind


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
    part: str | None  # for a road: which segment, or empty for the whole road


class Work(ApiModel):
    id: str
    asset_id: str
    title: str
    kind: WorkKind
    status: Literal["proposed", "approved", "in_progress", "awaiting_check", "completed"]
    started_on: date | None
    completed_on: date | None
    cost: int | None
    contractor: str | None
    scheme: str | None
    warranty_ends_on: date | None
    decision_reason: str | None
    part: str | None


class Photo(ApiModel):
    id: str
    inspection_id: str | None
    work_id: str | None
    stage: Literal["before", "during", "after"] | None
    captured_on: date
    url: str | None  # works for one hour; empty when the file cannot be opened
    trust_score: int | None
    trust_reasons: list[str]
    review_status: Literal["pending", "accepted", "rejected"]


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
    photos: list[Photo]


class NewRepair(ApiModel):
    title: str = Field(min_length=1, max_length=200)
    kind: WorkKind
    started_on: date
    cost: int = Field(ge=0, lt=10_000_000_000)
    contractor: str = Field(max_length=200)
    reason: str = Field(default="", max_length=1000)  # needed only when the duplicate check finds something


class CloseRepair(ApiModel):
    completed_on: date
    cost: int = Field(ge=0, lt=10_000_000_000)
    warranty_ends_on: date | None = None


class Reason(ApiModel):
    reason: str = Field(min_length=1, max_length=1000, pattern=r"\S")


class OldRecordLink(ApiModel):
    record_id: UUID
    linked: bool = True  # false removes the link


class RepairRequest(ApiModel):
    id: str
    asset_id: str
    asset_name: str
    asset_type: AssetType
    description: str
    severity: Condition
    status: Literal["requested", "approved", "rejected"]
    requested_on: date
    requested_by: str
    decided_on: date | None
    decision_reason: str | None
    photos: list[Photo]


class Approval(ApiModel):
    title: str = Field(min_length=1, max_length=200)
    kind: WorkKind
    starts_on: date
    cost: int = Field(ge=0, lt=10_000_000_000)
    contractor: str = Field(max_length=200)
    reason: str = Field(default="", max_length=1000)
