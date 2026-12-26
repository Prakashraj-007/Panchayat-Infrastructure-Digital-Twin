from pydantic import Field

from app.core.auth import CurrentUser
from app.core.schemas import ApiModel, Role


class RoleOption(ApiModel):
    role: Role
    summary: str


class Credentials(ApiModel):
    email: str = Field(min_length=3, max_length=254)
    password: str = Field(min_length=1, max_length=128)


class RenewRequest(ApiModel):
    refresh_token: str = Field(min_length=1, max_length=4096)


class Session(ApiModel):
    access_token: str
    refresh_token: str
    user: CurrentUser
