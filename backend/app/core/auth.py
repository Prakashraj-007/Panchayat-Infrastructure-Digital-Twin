"""Sign-in with Supabase Auth.

Add `user: CurrentUser = Depends(current_user)` to any endpoint that needs a signed-in user.
An endpoint without it is open to everyone.
"""

import json
import time
from concurrent.futures import ThreadPoolExecutor
from urllib.error import HTTPError, URLError
from urllib.parse import quote
from urllib.request import Request, urlopen

from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.core.config import settings
from app.core.schemas import ApiModel, Role

bearer = HTTPBearer(auto_error=False)

# Asking Supabase takes several round trips, so a signed-in user is remembered for a short time.
# A changed role takes up to this long to apply.
REMEMBER_SECONDS = 60
_signed_in: dict[str, tuple[float, "CurrentUser"]] = {}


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
    request = Request(
        settings.supabase_url.rstrip("/") + path,
        data=body if body is None or isinstance(body, bytes) else json.dumps(body).encode(),
        headers=headers,
        method=method,
    )
    try:
        with urlopen(request, timeout=15) as response:
            answer = response.read()
            return json.loads(answer) if answer else None  # a saved row comes back empty
    except HTTPError as error:
        if error.code == 429:
            raise HTTPException(429, "Too many attempts. Wait a minute and try again.") from error
        if path.startswith("/rest/") and error.code == 404:
            raise HTTPException(503, "The database needs an update. Run the newest docs/schema_update file.") from error
        if path.startswith("/storage/") and error.code != 401 and error.code < 500:
            raise HTTPException(400, "The photo storage did not accept this file.") from error
        if path.startswith("/rest/") and error.code in (400, 403, 409):
            raise HTTPException(400, "The database did not accept this. Check what you entered.") from error
        if error.code in (400, 401, 403):
            raise HTTPException(401, "Sign in again.") from error
        raise HTTPException(503, "The sign-in service did not answer. Try again.") from error
    except (URLError, TimeoutError, ValueError) as error:
        raise HTTPException(503, "The sign-in service could not be reached. Try again.") from error


def load_user(token: str) -> CurrentUser:
    """Supabase checks the token. The role and area come from the database, never from the client."""
    user_id = supabase_request("/auth/v1/user", token)["id"]
    with ThreadPoolExecutor() as pool:
        role_request = pool.submit(supabase_request, "/rest/v1/rpc/app_role", token, {})
        rows_request = pool.submit(
            supabase_request,
            f"/rest/v1/profiles?id=eq.{quote(user_id)}&select=name,block,panchayats(name,block)",
            token,
        )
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
    if len(_signed_in) >= 500:
        _signed_in.clear()
    _signed_in[token] = (time.monotonic(), user)
    return user
