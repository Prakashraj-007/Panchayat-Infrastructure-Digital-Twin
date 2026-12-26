"""Reads and changes Supabase as the signed-in user, so Row Level Security decides what is allowed.

Add `db: Database = Depends(get_db)` to an endpoint. It also requires sign-in.
"""

from concurrent.futures import ThreadPoolExecutor
from urllib.parse import quote, urlencode

from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials

from app.core.auth import CurrentUser, bearer, current_user, supabase_request
from app.core.config import settings


class Database:
    def __init__(self, user: CurrentUser, token: str):
        self.user = user
        self._token = token

    def select(self, table: str, **params: str) -> list[dict]:
        """Filters use the Supabase REST form, for example `code="eq.KK-RJ-RD-01"`."""
        return supabase_request(f"/rest/v1/{table}?{urlencode(params)}", self._token)

    def insert(self, table: str, row: dict) -> None:
        supabase_request(f"/rest/v1/{table}", self._token, row)

    def update(self, table: str, changes: dict, **filters: str) -> list[dict]:
        """Change the rows that match the filters, and return them.

        An empty list means nothing changed: no row matched, or the user may not change it.
        Put the state you expect in the filters, for example `status="eq.approved"`, so that two
        people cannot both make the same change.
        """
        if not filters:
            raise ValueError("update() needs a filter, or it would change every row")
        return supabase_request(
            f"/rest/v1/{table}?{urlencode(filters)}", self._token, changes, "PATCH", {"Prefer": "return=representation"}
        )

    def call(self, function: str, **arguments):
        """Run a database function."""
        return supabase_request(f"/rest/v1/rpc/{function}", self._token, arguments)

    def upload(self, bucket: str, path: str, data: bytes, content_type: str) -> None:
        """Store a new file. An existing file is never replaced."""
        supabase_request(
            f"/storage/v1/object/{bucket}/{quote(path)}", self._token, data, headers={"Content-Type": content_type}
        )

    def file_links(self, bucket: str, paths: list[str], seconds: int = 3600) -> dict[str, str]:
        """Links that open private files for a limited time. A file that cannot be opened is left out."""
        if not paths:
            return {}
        answer = supabase_request(
            f"/storage/v1/object/sign/{bucket}", self._token, {"expiresIn": seconds, "paths": paths}
        )
        base = settings.supabase_url.rstrip("/") + "/storage/v1"
        return {item["path"]: base + item["signedURL"] for item in answer if item.get("signedURL")}

    def select_all(self, *queries: tuple[str, dict[str, str]]) -> list[list[dict]]:
        """Run several `(table, params)` reads at the same time, which is much faster than one by one."""
        with ThreadPoolExecutor() as pool:
            return list(pool.map(lambda query: self.select(query[0], **query[1]), queries))


def get_db(
    user: CurrentUser = Depends(current_user),
    credentials: HTTPAuthorizationCredentials = Depends(bearer),
) -> Database:
    return Database(user, credentials.credentials)
