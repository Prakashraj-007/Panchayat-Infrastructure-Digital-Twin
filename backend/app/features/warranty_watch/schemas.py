from datetime import date

from app.core.schemas import ApiModel, Condition


class Warranty(ApiModel):
    asset_id: str
    asset_name: str
    panchayat: str
    contractor: str
    condition: Condition
    ends_on: date
    inspect_by: date


class NoticeDraft(ApiModel):
    asset_id: str
    asset_name: str
    subject: str
    body: str
