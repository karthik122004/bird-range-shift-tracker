"""
Database access for the FastAPI backend.

Reads only from two small, hosted tables in Postgres, both pushed there by
data-pipeline/sync_to_postgres.py -- never touches the raw or intermediate
pipeline data directly, per the SRS's Security non-functional requirement:
"The hosted database shall expose only the small, final results table to
the API -- never the raw or intermediate pipeline data."
  - species_range_shift: one row per species, the main results table.
  - species_grid_points_by_year: one row per species/individual-year/
    grid-cell, real sighting-density data used to drive the dashboard's
    year slider (cumulative reveal as the slider moves). Not raw
    occurrence records -- those stay local in DuckDB; these are
    pre-aggregated 1-degree grid cells from the dbt marts layer, same
    small/derived posture as the table above, just a finer grain
    (per-year instead of one row per species).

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


# Explicit column lists for every query below, used to build result
# dicts -- NOT con.columns (pg8000's post-hoc "what columns did that
# query return" introspection). con.columns turned out to be unreliable
# under concurrent requests against Neon's pooled connection: it would
# occasionally come back empty or misaligned, producing a KeyError on
# whichever field got looked up first, on an essentially random
# species/request each time. Since every query here already names its
# columns explicitly, there's no need to ask the connection to tell us
# what it gave back -- we already know.
SPECIES_LIST_COLUMNS = ["slug", "species", "common_name"]

SPECIES_DETAIL_COLUMNS = [
    "slug", "species", "common_name",
    "naive_lat_earlier", "naive_lon_earlier",
    "naive_lat_recent", "naive_lon_recent",
    "naive_occurrences_earlier", "naive_occurrences_recent",
    "naive_shift_km", "naive_bearing_degrees", "naive_shift_direction",
    "weighted_lat_earlier", "weighted_lon_earlier",
    "weighted_lat_recent", "weighted_lon_recent",
    "weighted_cells_earlier", "weighted_cells_recent",
    "weighted_shift_km", "weighted_bearing_degrees", "weighted_shift_direction",
    "earlier_mean_temp_c", "recent_mean_temp_c", "temp_delta_c",
    "warming_slope_c_per_year", "projected_warming_over_30yr_c",
    "year_temp_correlation",
]

YEAR_POINT_COLUMNS = ["year", "lat", "lon", "species_count"]

ANNUAL_TEMP_COLUMNS = ["year", "mean_annual_temp_c", "fitted_temp_c", "period"]


def get_all_species() -> list:
    """Minimal fields for the dashboard's species dropdown/search."""
    con = _connect()
    try:
        rows = con.run(
            f"SELECT {', '.join(SPECIES_LIST_COLUMNS)} FROM species_range_shift "
            "ORDER BY common_name"
        )
        return [dict(zip(SPECIES_LIST_COLUMNS, row)) for row in rows]
    except pg8000.native.Error as e:
        raise DatabaseUnavailable(str(e)) from e
    finally:
        con.close()


def get_species_by_slug(slug: str) -> Optional[dict]:
    """Full row for one species, or None if the slug doesn't exist."""
    con = _connect()
    try:
        rows = con.run(
            f"SELECT {', '.join(SPECIES_DETAIL_COLUMNS)} FROM species_range_shift "
            "WHERE slug = :slug",
            slug=slug,
        )
        if not rows:
            return None
        return dict(zip(SPECIES_DETAIL_COLUMNS, rows[0]))
    except pg8000.native.Error as e:
        raise DatabaseUnavailable(str(e)) from e
    finally:
        con.close()


def get_annual_temp() -> list:
    """Year-by-year regional mean temperature with a fitted trend-line
    value per year -- the row-level companion to the two-period summary
    already embedded in each species row (earlier_mean_temp_c etc.). Not
    species-specific, so unlike the other two functions here this takes
    no slug and is called once, not per-species."""
    con = _connect()
    try:
        rows = con.run(
            f"SELECT {', '.join(ANNUAL_TEMP_COLUMNS)} FROM annual_temp ORDER BY year"
        )
        return [dict(zip(ANNUAL_TEMP_COLUMNS, row)) for row in rows]
    except pg8000.native.Error as e:
        raise DatabaseUnavailable(str(e)) from e
    finally:
        con.close()


def get_species_grid_points_by_year(slug: str) -> list:
    """All sighting-density grid cells, across every year, for one
    species. Returns an empty list for an unknown slug rather than
    erroring -- this endpoint is a supplementary visualization detail, not
    one of the SRS's numbered use cases, so it mirrors Use Case 5's data
    shape without needing its own not-found handling: the main
    /species/{slug} endpoint is what tells the caller whether the slug is
    real."""
    con = _connect()
    try:
        rows = con.run(
            f"SELECT {', '.join(YEAR_POINT_COLUMNS)} FROM species_grid_points_by_year "
            "WHERE slug = :slug ORDER BY year, lat, lon",
            slug=slug,
        )
        return [dict(zip(YEAR_POINT_COLUMNS, row)) for row in rows]
    except pg8000.native.Error as e:
        raise DatabaseUnavailable(str(e)) from e
    finally:
        con.close()
