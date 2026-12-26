from fastapi import APIRouter

from app.core.errors import not_implemented
from app.features.auth import service
from app.features.auth.schemas import RoleOption

router = APIRouter()


@router.get("/roles")
def get_roles() -> list[RoleOption]:
    return service.list_roles()


@router.post("/login")
def login() -> None:
    not_implemented("sign-in with Supabase Auth")
