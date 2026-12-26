from typing import NoReturn

from fastapi import HTTPException


def not_implemented(what: str) -> NoReturn:
    raise HTTPException(status_code=501, detail=f"Not implemented yet: {what}.")


def not_found(what: str) -> NoReturn:
    raise HTTPException(status_code=404, detail=f"Not found: {what}.")
