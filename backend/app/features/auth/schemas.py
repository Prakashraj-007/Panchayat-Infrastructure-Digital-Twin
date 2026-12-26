from app.core.schemas import ApiModel, Role


class RoleOption(ApiModel):
    role: Role
    summary: str
