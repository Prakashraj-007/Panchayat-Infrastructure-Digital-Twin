"""Database access for daily jobs, which run with no signed-in user.

The service key skips every access rule, so this must never be used while answering a request.
It works only inside `python -m app.jobs`.
"""

import httpx
from fastapi import HTTPException

from app.core.auth import supabase_request
from app.core.config import settings
from app.core.database import Database


class ServerDatabase(Database):
    """The same helpers as Database, but it sees every panchayat. There is no `user`."""

    def __init__(self):
        self._token = settings.supabase_service_role_key.get_secret_value()
        if not self._token:
            raise RuntimeError("Fill in SUPABASE_SERVICE_ROLE_KEY in backend/.env to run daily jobs.")

    def _send(self, path, body=None, method=None, headers=None):
        return supabase_request(path, self._token, body, method, {**(headers or {}), "apikey": self._token})

    def select(self, table: str, **params: str) -> list[dict]:
        """Every matching row. Supabase gives at most 1000 at a time, so this asks until none are left.

        With your own `limit` it asks once.
        """
        if "limit" in params:
            return super().select(table, **params)
        params.setdefault("order", "id")
        rows: list[dict] = []
        while page := super().select(table, **params, offset=str(len(rows))):
            rows += page
        return rows

    def insert_new(self, table: str, row: dict) -> bool:
        """Add a row unless a unique rule says it is already there. False means it was there.

        This makes a job safe to run twice, for example with the unique rules on `tasks`.
        """
        try:
            self.insert(table, row)
            return True
        except HTTPException as error:
            cause = error.__cause__
            if isinstance(cause, httpx.HTTPStatusError) and cause.response.status_code == 409 \
                    and cause.response.json().get("code") == "23505":
                return False
            raise
