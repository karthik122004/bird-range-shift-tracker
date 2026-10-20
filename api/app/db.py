"""
Database access for the FastAPI backend.

Reads only from the small, hosted species_range_shift table in Postgres
(pushed there by data-pipeline/sync_to_postgres.py) -- never touches the
raw or intermediate pipeline data, per the SRS's Security non-functional
requirement: "The hosted database shall expose only the small, final
results table to the API -- never the raw or intermediate pipeline data."

Uses pg8000 (pure Python, no compiled C extension) rather than psycopg2 --
psycopg2-binary's wheels hit a broken-dylib error on this project's dev
machine, and a pure-Python driver sidesteps that whole class of
platform/architecture problem, both locally and later when this gets
deployed somewhere.
"""
import os
from pathlib import Path
from typing import Optional
from urllib.parse import urlparse

import pg8000.native
from dotenv import load_dotenv

REPO_ROOT = Path(__file__).resolve().parents[2]
load_dotenv(REPO_ROOT / ".env")

DATABASE_URL = os.environ.get("DATABASE_URL")


class DatabaseUnavailable(Exception):
    """Raised when Postgres can't be reached or a query fails -- lets the
    API return a clean 503 instead of an unhandled exception (Robustness
    NFR)."""


def _parse_database_url(database_url: str) -> dict:
    parsed = urlparse(database_url)
    return {
        "user": parsed.username,
        "password": parsed.password,
        "host": parsed.hostname,
        "port": parsed.port or 5432,
        "database": parsed.path.lstrip("/"),
    }


def _connect():
    if not DATABASE_URL:
        raise DatabaseUnavailable("DATABASE_URL is not configured")
    try:
        kwargs = _parse_database_url(DATABASE_URL)
        return pg8000.native.Connection(ssl_context=True, **kwargs)
    except pg8000.native.Error as e:
        raise DatabaseUnavailable(str(e)) from e
    except OSError as e:
        raise DatabaseUnavailable(str(e)) from e


def get_all_species() -> list:
    """Minimal fields for the dashboard's species dropdown/search."""
    con = _connect()
    try:
        rows = con.run(
            "SELECT slug, species, common_name FROM species_range_shift ORDER BY common_name"
        )
        cols = [c["name"] for c in con.columns]
        return [dict(zip(cols, row)) for row in rows]
    except pg8000.native.Error as e:
        raise DatabaseUnavailable(str(e)) from e
    finally:
        con.close()


def get_species_by_slug(slug: str) -> Optional[dict]:
    """Full row for one species, or None if the slug doesn't exist."""
    con = _connect()
    try:
        rows = con.run("SELECT * FROM species_range_shift WHERE slug = :slug", slug=slug)
        if not rows:
            return None
        cols = [c["name"] for c in con.columns]
        return dict(zip(cols, rows[0]))
    except pg8000.native.Error as e:
        raise DatabaseUnavailable(str(e)) from e
    finally:
        con.close()
