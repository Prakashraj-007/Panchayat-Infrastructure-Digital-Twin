from fastapi import APIRouter, Depends

from app.core.auth import CurrentUser, current_user
from app.features.auth import service
from app.features.auth.schemas import Credentials, RoleOption, Session

router = APIRouter()


@router.get("/roles")
def get_roles() -> list[RoleOption]:
    return service.list_roles()


@router.post("/login")
def login(credentials: Credentials) -> Session:
    return service.sign_in(credentials)


@router.get("/me")
def me(user: CurrentUser = Depends(current_user)) -> CurrentUser:
    return user
