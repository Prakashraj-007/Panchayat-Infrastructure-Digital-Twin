from fastapi import APIRouter, Depends, File, Form, UploadFile

from app.core.auth import current_user
from app.core.database import Database, get_db
from app.core.schemas import Saved
from app.features.asset_map import csv_import, service
from app.features.asset_map.schemas import ImportResult, MapAsset, NewAsset, NewAssetSaved, Panchayat

router = APIRouter(dependencies=[Depends(current_user)])


@router.get("/assets")
def get_assets(db: Database = Depends(get_db)) -> list[MapAsset]:
    return service.list_assets(db)


@router.post("/assets")
def post_asset(asset: NewAsset, db: Database = Depends(get_db)) -> NewAssetSaved:
    return service.add_asset(db, asset)


@router.post("/assets/{asset_id}/verify")
def post_verify(asset_id: str, db: Database = Depends(get_db)) -> Saved:
    return service.approve_asset(db, asset_id)


@router.post("/import")
def post_import(
    file: UploadFile = File(), save: bool = Form(default=False), db: Database = Depends(get_db),
) -> ImportResult:
    """Checks every row. With `save`, the good rows are saved as well."""
    return csv_import.import_assets(db, file, save)


@router.get("/panchayats")
def get_panchayats(db: Database = Depends(get_db)) -> list[Panchayat]:
    return service.list_panchayats(db)
