"""Reads Supabase tables as the signed-in user, so Row Level Security decides which rows come back.

Add `db: Database = Depends(get_db)` to an endpoint. It also requires sign-in.
"""

from concurrent.futures import ThreadPoolExecutor
from urllib.parse import urlencode

from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials

from app.core.auth import CurrentUser, bearer, current_user, supabase_request


class Database:
    def __init__(self, user: CurrentUser, token: str):
        self.user = user
        self._token = token

    def select(self, table: str, **params: str) -> list[dict]:
        """Filters use the Supabase REST form, for example `code="eq.KK-RJ-RD-01"`."""
        return supabase_request(f"/rest/v1/{table}?{urlencode(params)}", self._token)

    def insert(self, table: str, row: dict) -> None:
        supabase_request(f"/rest/v1/{table}", self._token, row)

    def select_all(self, *queries: tuple[str, dict[str, str]]) -> list[list[dict]]:
        """Run several `(table, params)` reads at the same time, which is much faster than one by one."""
        with ThreadPoolExecutor() as pool:
            return list(pool.map(lambda query: self.select(query[0], **query[1]), queries))


def get_db(
    user: CurrentUser = Depends(current_user),
    credentials: HTTPAuthorizationCredentials = Depends(bearer),
) -> Database:
    return Database(user, credentials.credentials)
