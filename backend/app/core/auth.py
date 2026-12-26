"""Sign-in with Supabase Auth.

Add `user: CurrentUser = Depends(current_user)` to any endpoint that needs a signed-in user.
An endpoint without it is open to everyone.
"""

import json
from urllib.error import HTTPError, URLError
from urllib.parse import quote
from urllib.request import Request, urlopen

from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.core.config import settings
from app.core.schemas import ApiModel, Role

bearer = HTTPBearer(auto_error=False)


class CurrentUser(ApiModel):
    id: str
    name: str
    role: Role
    block: str | None
    panchayat: str | None


def supabase_request(path: str, token: str | None = None, body: dict | None = None):
    """Call Supabase with the public key. With a user token, Row Level Security applies to that user."""
    if not settings.supabase_url or not settings.supabase_anon_key:
        raise HTTPException(503, "Sign-in is not set up. Fill in SUPABASE_URL and SUPABASE_ANON_KEY in backend/.env.")
    headers = {"apikey": settings.supabase_anon_key, "Content-Type": "application/json"}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    request = Request(
        settings.supabase_url.rstrip("/") + path,
        data=None if body is None else json.dumps(body).encode(),
        headers=headers,
    )
    try:
        with urlopen(request, timeout=15) as response:
            return json.load(response)
    except HTTPError as error:
        if error.code == 429:
            raise HTTPException(429, "Too many attempts. Wait a minute and try again.") from error
        if error.code in (400, 401, 403):
            raise HTTPException(401, "Sign in again.") from error
        raise HTTPException(503, "The sign-in service did not answer. Try again.") from error
    except (URLError, TimeoutError, ValueError) as error:
        raise HTTPException(503, "The sign-in service could not be reached. Try again.") from error


def load_user(token: str) -> CurrentUser:
    """Supabase checks the token. The role and area come from the database, never from the client."""
    user_id = supabase_request("/auth/v1/user", token)["id"]
    role = supabase_request("/rest/v1/rpc/app_role", token, {})
    rows = supabase_request(
        f"/rest/v1/profiles?id=eq.{quote(user_id)}&select=name,block,panchayats(name,block)", token
    )
    if not role or not rows:
        raise HTTPException(403, "This account has no role yet. Ask the district office to set it up.")
    profile = rows[0]
    panchayat = profile["panchayats"] or {}
    return CurrentUser(
        id=user_id,
        name=profile["name"],
        role=role,
        block=panchayat.get("block") or profile["block"],
        panchayat=panchayat.get("name"),
    )


def current_user(credentials: HTTPAuthorizationCredentials | None = Depends(bearer)) -> CurrentUser:
    if credentials is None:
        raise HTTPException(401, "Sign in first.")
    return load_user(credentials.credentials)
