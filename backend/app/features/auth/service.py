from fastapi import HTTPException

from app.core.auth import load_user, remember, supabase_request
from app.features.auth.schemas import Credentials, RenewRequest, RoleOption, Session


def sign_in(credentials: Credentials) -> Session:
    try:
        answer = supabase_request(
            "/auth/v1/token?grant_type=password",
            body={"email": credentials.email, "password": credentials.password},
        )
    except HTTPException as error:
        if error.status_code == 401:
            raise HTTPException(401, "Wrong email or password.") from error
        raise
    return _session(answer)


def renew(request: RenewRequest) -> Session:
    """Each refresh token works once. Supabase answers with the next one."""
    return _session(supabase_request(
        "/auth/v1/token?grant_type=refresh_token", body={"refresh_token": request.refresh_token}
    ))


def _session(answer: dict) -> Session:
    token = answer["access_token"]
    user = load_user(token)
    remember(token, user)  # so the first screen does not ask again
    return Session(access_token=token, refresh_token=answer["refresh_token"], user=user)


def list_roles() -> list[RoleOption]:
    return [
        RoleOption(role="district", summary="See every block, spending and the repair ranking."),
        RoleOption(role="block", summary="Follow the panchayats in one block and review evidence."),
        RoleOption(role="panchayat", summary="Manage one panchayat's assets, works and warranties."),
        RoleOption(role="field", summary="Visit nearby assets, take photos and fill checklists."),
    ]
