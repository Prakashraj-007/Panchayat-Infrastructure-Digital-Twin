"""Reads and changes Supabase as the signed-in user, so Row Level Security decides what is allowed.

Add `db: Database = Depends(get_db)` to an endpoint. It also requires sign-in.
"""

from concurrent.futures import ThreadPoolExecutor
from urllib.parse import quote, urlencode

from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials

from app.core.auth import CurrentUser, bearer, current_user, supabase_request
from app.core.config import settings


PAGE = 1000  # Supabase returns at most this many rows for one request


class Database:
    def __init__(self, user: CurrentUser, token: str):
        self.user = user
        self._token = token

    def _send(self, path: str, body: dict | list[dict] | bytes | None = None, method: str | None = None,
              headers: dict[str, str] | None = None):
        return supabase_request(path, self._token, body, method, headers)

    def select(self, table: str, **params: str) -> list[dict]:
        """Filters use the Supabase REST form, for example `code="eq.KK-RJ-RD-01"`."""
        return self._send(f"/rest/v1/{table}?{urlencode(params)}")

    def select_every(self, table: str, **params: str) -> list[dict]:
        """All rows, page by page. `params` needs an `order` that ends in a unique column, so no row is missed."""
        rows: list[dict] = []
        while True:
            page = self.select(table, **params, limit=str(PAGE), offset=str(len(rows)))
            rows += page
            if len(page) < PAGE:
                return rows

    def insert(self, table: str, row: dict | list[dict]) -> None:
        """A list saves every row or, if one is refused, none. All its rows need the same keys."""
        self._send(f"/rest/v1/{table}", row)

    def update(self, table: str, changes: dict, **filters: str) -> list[dict]:
        """Change the rows that match the filters, and return them.

        An empty list means nothing changed: no row matched, or the user may not change it.
        Put the state you expect in the filters, for example `status="eq.approved"`, so that two
        people cannot both make the same change.
        """
        if not filters:
            raise ValueError("update() needs a filter, or it would change every row")
        return self._send(
            f"/rest/v1/{table}?{urlencode(filters)}", changes, "PATCH", {"Prefer": "return=representation"}
        )

    def call(self, function: str, **arguments):
        """Run a database function."""
        return self._send(f"/rest/v1/rpc/{function}", arguments)

    def upload(self, bucket: str, path: str, data: bytes, content_type: str) -> None:
        """Store a new file. An existing file is never replaced."""
        self._send(
            f"/storage/v1/object/{bucket}/{quote(path)}", data, headers={"Content-Type": content_type}
        )

    def file_links(self, bucket: str, paths: list[str], seconds: int = 3600) -> dict[str, str]:
        """Links that open private files for a limited time. A file that cannot be opened is left out."""
        if not paths:
            return {}
        answer = self._send(
            f"/storage/v1/object/sign/{bucket}", {"expiresIn": seconds, "paths": paths}
        )
        base = settings.supabase_url.rstrip("/") + "/storage/v1"
        return {item["path"]: base + item["signedURL"] for item in answer if item.get("signedURL")}

    def select_all(self, *queries: tuple[str, dict[str, str]]) -> list[list[dict]]:
        """Run several `(table, params)` reads at the same time, which is much faster than one by one."""
        with ThreadPoolExecutor() as pool:
            return list(pool.map(lambda query: self.select(query[0], **query[1]), queries))

    def select_every_all(self, *queries: tuple[str, dict[str, str]]) -> list[list[dict]]:
        """Like `select_all`, but with every row of each table. Each query needs an `order`."""
        with ThreadPoolExecutor() as pool:
            return list(pool.map(lambda query: self.select_every(query[0], **query[1]), queries))


def get_db(
    user: CurrentUser = Depends(current_user),
    credentials: HTTPAuthorizationCredentials = Depends(bearer),
) -> Database:
    return Database(user, credentials.credentials)
