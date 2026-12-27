"""Runs the daily jobs: `python -m app.jobs`, or `python -m app.jobs rain_inspections` for one feature.

A feature adds a job with a `jobs.py` that has `run_daily(db, today)`. There is no list to edit.
The job returns a short text, for example "3 tasks added". It must be safe to run twice.
No web address starts a job, so nobody can trigger one from outside.
"""

import sys
from datetime import date, datetime, timedelta, timezone
from importlib import import_module
from importlib.util import find_spec
from pkgutil import iter_modules

from fastapi import HTTPException

from app import features
from app.core.server import ServerDatabase

INDIA = timezone(timedelta(hours=5, minutes=30))


def find_jobs() -> list[str]:
    return [
        module.name for module in iter_modules(features.__path__)
        if module.ispkg and find_spec(f"app.features.{module.name}.jobs")
    ]


def run(names: list[str], today: date) -> bool:
    """One failed job does not stop the others. Returns False if any failed."""
    db = ServerDatabase()
    all_good = True
    for name in names:
        try:
            print(f"{name}: {import_module(f'app.features.{name}.jobs').run_daily(db, today)}")
        except Exception as error:  # a job may fail in any way, and the rest must still run
            all_good = False
            reason = error.detail if isinstance(error, HTTPException) else f"{type(error).__name__}: {error}"
            print(f"{name}: FAILED. {reason}", file=sys.stderr)
    return all_good


def main() -> int:
    found = find_jobs()
    wanted = sys.argv[1:] or found
    unknown = [name for name in wanted if name not in found]
    if unknown:
        print(f"No daily job in: {', '.join(unknown)}. Jobs: {', '.join(found) or 'none yet'}.", file=sys.stderr)
        return 1
    if not wanted:
        print("No feature has a daily job yet.")
        return 0
    return 0 if run(wanted, datetime.now(INDIA).date()) else 1


if __name__ == "__main__":
    sys.exit(main())
