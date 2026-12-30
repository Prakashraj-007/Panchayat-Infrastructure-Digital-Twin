"""Sign-in with Supabase Auth.

Add `user: CurrentUser = Depends(current_user)` to any endpoint that needs a signed-in user.
An endpoint without it is open to everyone.
"""

import base64
import json
import ssl
import time
from concurrent.futures import ThreadPoolExecutor
from urllib.parse import quote

import httpx
from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.core.config import settings
from app.core.schemas import ApiModel, Role

bearer = HTTPBearer(auto_error=False)

# Asking Supabase takes several round trips, so a signed-in user is remembered for a short time.
# A changed role takes up to this long to apply.
REMEMBER_SECONDS = 60
_signed_in: dict[str, tuple[float, "CurrentUser"]] = {}

# Connections to Supabase stay open between requests. A new one each time made every request much slower.
_supabase = httpx.Client(
    timeout=15, verify=ssl.create_default_context(),
    limits=httpx.Limits(max_connections=40, max_keepalive_connections=20, keepalive_expiry=90),
)


class CurrentUser(ApiModel):
    id: str
    name: str
    role: Role
    block: str | None
    panchayat: str | None


def supabase_request(
    path: str,
    token: str | None = None,
    body: dict | list[dict] | bytes | None = None,
    method: str | None = None,
    headers: dict[str, str] | None = None,
):
    """Call Supabase with the public key. With a user token, Row Level Security applies to that user.

    A `bytes` body is sent as it is, for files. Without `method`, a body means POST.
    """
    if not settings.supabase_url or not settings.supabase_anon_key:
        raise HTTPException(503, "Sign-in is not set up. Fill in SUPABASE_URL and SUPABASE_ANON_KEY in backend/.env.")
    headers = {"apikey": settings.supabase_anon_key, "Content-Type": "application/json", **(headers or {})}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    method = method or ("GET" if body is None else "POST")
    url = settings.supabase_url.rstrip("/") + path
    data = body if body is None or isinstance(body, bytes) else json.dumps(body).encode()
    try:
        try:
            response = _supabase.request(method, url, content=data, headers=headers)
        except (httpx.NetworkError, httpx.RemoteProtocolError):
            if method != "GET":  # a change may have been saved already, so it is never sent twice
                raise
            response = _supabase.request(method, url, headers=headers)
        response.raise_for_status()
        return json.loads(response.content) if response.content else None  # a saved row comes back empty
    except httpx.HTTPStatusError as error:
        code = error.response.status_code
        if code == 429:
            raise HTTPException(429, "Too many attempts. Wait a minute and try again.") from error
        if path.startswith("/rest/") and code == 404:
            raise HTTPException(503, "The database needs an update. Run the newest docs/schema_update file.") from error
        if path.startswith("/storage/") and code != 401 and code < 500:
            raise HTTPException(400, "The photo storage did not accept this file.") from error
        if path.startswith("/rest/") and code in (400, 403, 409):
            raise HTTPException(400, "The database did not accept this. Check what you entered.") from error
        if code in (400, 401, 403):
            raise HTTPException(401, "Sign in again.") from error
        raise HTTPException(503, "The sign-in service did not answer. Try again.") from error
    except (httpx.HTTPError, ValueError) as error:
        raise HTTPException(503, "The sign-in service could not be reached. Try again.") from error


def _claimed_id(token: str) -> str:
    """The user id written in the token. It is not proof: `load_user` compares it with Supabase's answer."""
    try:
        part = token.split(".")[1]
        return str(json.loads(base64.urlsafe_b64decode(part + "=" * (-len(part) % 4)))["sub"])
    except (IndexError, KeyError, TypeError, ValueError) as error:
        raise HTTPException(401, "Sign in again.") from error


def load_user(token: str) -> CurrentUser:
    """Supabase checks the token. The role and area come from the database, never from the client."""
    user_id = _claimed_id(token)
    with ThreadPoolExecutor() as pool:
        check = pool.submit(supabase_request, "/auth/v1/user", token)
        role_request = pool.submit(supabase_request, "/rest/v1/rpc/app_role", token, {})
        rows_request = pool.submit(
            supabase_request,
            f"/rest/v1/profiles?id=eq.{quote(user_id)}&select=name,block,panchayats(name,block)",
            token,
        )
        if check.result()["id"] != user_id:
            raise HTTPException(401, "Sign in again.")
        role, rows = role_request.result(), rows_request.result()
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


def remember(token: str, user: CurrentUser) -> None:
    if len(_signed_in) >= 500:
        _signed_in.clear()
    _signed_in[token] = (time.monotonic(), user)


def officers_only(user: CurrentUser, what: str) -> None:
    """A clear message for field staff. The database rules refuse them as well."""
    if user.role == "field":
        raise HTTPException(403, f"Only officers can {what}.")


def current_user(credentials: HTTPAuthorizationCredentials | None = Depends(bearer)) -> CurrentUser:
    if credentials is None:
        raise HTTPException(401, "Sign in first.")
    token = credentials.credentials
    saved = _signed_in.get(token)
    if saved and time.monotonic() - saved[0] < REMEMBER_SECONDS:
        return saved[1]
    user = load_user(token)
    remember(token, user)
    return user
