"""
Push the final, small results table (mart_range_shift_summary) from the
local DuckDB pipeline to the hosted Neon Postgres database.

Per the SRS's Design and Implementation Constraints: "Raw and intermediate
data are computed and stored locally (DuckDB) at no hosting cost; only the
small, final results table is pushed to a hosted Postgres database for the
API to read." This script is that push step.

Re-runnable: drops and recreates the Postgres table's contents from
scratch each time (TRUNCATE + re-insert), matching the full-refresh
philosophy used everywhere else in this pipeline -- no incremental/append
logic to keep in sync, so re-running after any dbt rebuild is always safe.

Requires DATABASE_URL in a .env file at the repo root (see README).

Usage:
    python3 sync_to_postgres.py            # reads DuckDB, pushes to Postgres
    python3 sync_to_postgres.py --dry-run  # reads DuckDB only, prints what
                                            # would be pushed, skips Postgres
"""
import argparse
import math
import os
import sys
from pathlib import Path

import duckdb

REPO_ROOT = Path(__file__).resolve().parent.parent
DB_PATH = Path(__file__).parent / "bird_range_shift.duckdb"

# Scientific name -> (common name, URL-friendly slug). Keep in sync with
# fetch_gbif.py's SPECIES list -- the API's /species/{slug} path and the
# dashboard's dropdown both key off this slug.
SPECIES_META = {
    "Melanerpes carolinus": ("Red-bellied Woodpecker", "red-bellied-woodpecker"),
    "Thryothorus ludovicianus": ("Carolina Wren", "carolina-wren"),
    "Baeolophus bicolor": ("Tufted Titmouse", "tufted-titmouse"),
    "Cardinalis cardinalis": ("Northern Cardinal", "northern-cardinal"),
    "Poecile carolinensis": ("Carolina Chickadee", "carolina-chickadee"),
    "Coragyps atratus": ("Black Vulture", "black-vulture"),
}

# Single source of truth for column order -- used to build CREATE_TABLE_SQL,
# the INSERT statement, and the row tuples, so the three can never drift out
# of sync with each other. Each entry is (column_name, postgres_type, python_kind)
# where python_kind is "float", "int", or "text".
COLUMNS = [
    ("slug", "text PRIMARY KEY", "text"),
    ("species", "text NOT NULL", "text"),
    ("common_name", "text NOT NULL", "text"),
    ("naive_lat_earlier", "double precision", "float"),
    ("naive_lon_earlier", "double precision", "float"),
    ("naive_lat_recent", "double precision", "float"),
    ("naive_lon_recent", "double precision", "float"),
    ("naive_occurrences_earlier", "bigint", "int"),
    ("naive_occurrences_recent", "bigint", "int"),
    ("naive_shift_km", "double precision", "float"),
    ("naive_bearing_degrees", "double precision", "float"),
    ("naive_shift_direction", "text", "text"),
    ("weighted_lat_earlier", "double precision", "float"),
    ("weighted_lon_earlier", "double precision", "float"),
    ("weighted_lat_recent", "double precision", "float"),
    ("weighted_lon_recent", "double precision", "float"),
    ("weighted_cells_earlier", "bigint", "int"),
    ("weighted_cells_recent", "bigint", "int"),
    ("weighted_shift_km", "double precision", "float"),
    ("weighted_bearing_degrees", "double precision", "float"),
    ("weighted_shift_direction", "text", "text"),
    ("earlier_mean_temp_c", "double precision", "float"),
    ("recent_mean_temp_c", "double precision", "float"),
    ("temp_delta_c", "double precision", "float"),
    ("warming_slope_c_per_year", "double precision", "float"),
    ("projected_warming_over_30yr_c", "double precision", "float"),
    ("year_temp_correlation", "double precision", "float"),
]

# sanity check at import time: no duplicate column names
_names = [c[0] for c in COLUMNS]
assert len(_names) == len(set(_names)), f"duplicate column name in COLUMNS: {_names}"

INSERT_COLUMNS = [c[0] for c in COLUMNS]
# columns that come straight from mart_range_shift_summary (everything
# except the three we add ourselves: slug, species, common_name)
SOURCE_COLUMNS = [c for c in COLUMNS if c[0] not in ("slug", "species", "common_name")]

CREATE_TABLE_SQL = "CREATE TABLE IF NOT EXISTS species_range_shift (\n    " + \
    ",\n    ".join(f"{name} {pg_type}" for name, pg_type, _ in COLUMNS) + \
    "\n);"

# A second, separate table: real sighting-density grid cells by
# individual year (not period), behind the dashboard's year slider --
# cumulative reveal as the slider moves, which needs finer time
# resolution than the two-period split used for the centroid math.
# Composite primary key instead of a surrogate id -- a given
# species/year/cell combination is naturally unique, and this lets
# re-running the sync safely overwrite in place via TRUNCATE + re-insert,
# same philosophy as the table above.
YEAR_POINT_COLUMNS = [
    ("slug", "text NOT NULL", "text"),
    ("species", "text NOT NULL", "text"),
    ("year", "integer NOT NULL", "int"),
    ("lat", "double precision NOT NULL", "float"),
    ("lon", "double precision NOT NULL", "float"),
    ("species_count", "bigint NOT NULL", "int"),
]
YEAR_POINT_INSERT_COLUMNS = [c[0] for c in YEAR_POINT_COLUMNS]
YEAR_POINTS_CREATE_TABLE_SQL = (
    "CREATE TABLE IF NOT EXISTS species_grid_points_by_year (\n    "
    + ",\n    ".join(f"{name} {pg_type}" for name, pg_type, _ in YEAR_POINT_COLUMNS)
    + ",\n    PRIMARY KEY (slug, year, lat, lon)\n);"
)

# A third table: the year-by-year regional temperature series with a
# fitted trend-line value per year -- the row-level companion to the
# two-period summary already embedded in species_range_shift
# (earlier_mean_temp_c etc.). Lets the frontend chart the actual warming
# trend instead of only the two summary numbers. year is a natural
# primary key -- one row per calendar year, nothing to key on besides.
ANNUAL_TEMP_COLUMNS = [
    ("year", "integer PRIMARY KEY", "int"),
    ("mean_annual_temp_c", "double precision NOT NULL", "float"),
    ("fitted_temp_c", "double precision NOT NULL", "float"),
    ("period", "text NOT NULL", "text"),
]
ANNUAL_TEMP_INSERT_COLUMNS = [c[0] for c in ANNUAL_TEMP_COLUMNS]
ANNUAL_TEMP_CREATE_TABLE_SQL = (
    "CREATE TABLE IF NOT EXISTS annual_temp (\n    "
    + ",\n    ".join(f"{name} {pg_type}" for name, pg_type, _ in ANNUAL_TEMP_COLUMNS)
    + "\n);"
)


def _coerce(value, kind):
    if value is None or (isinstance(value, float) and math.isnan(value)):
        return None
    if kind == "float":
        return float(value)
    if kind == "int":
        return int(round(value))
    return value


def build_rows():
    """Read mart_range_shift_summary from DuckDB and shape it into the
    exact rows/types the Postgres table expects. No network needed."""
    if not DB_PATH.exists():
        sys.exit(f"DuckDB file not found at {DB_PATH} -- run the dbt pipeline first.")

    con = duckdb.connect(str(DB_PATH), read_only=True)
    df = con.execute("SELECT * FROM mart_range_shift_summary ORDER BY species").df()
    con.close()

    missing = set(df["species"]) - set(SPECIES_META)
    if missing:
        sys.exit(
            f"SPECIES_META in this script is missing an entry for: {missing}. "
            "Add it before syncing, or the API won't have a slug/common name for this species."
        )

    rows = []
    for _, r in df.iterrows():
        species = r["species"]
        common_name, slug = SPECIES_META[species]
        row = {"slug": slug, "species": species, "common_name": common_name}
        for name, _pg_type, kind in SOURCE_COLUMNS:
            row[name] = _coerce(r[name], kind)
        rows.append(row)
    return rows


def build_year_point_rows():
    """Read mart_species_grid_points_by_year from DuckDB -- real
    sighting-density grid cells by individual year, for the dashboard's
    year slider -- and shape it into Postgres rows. No network needed."""
    if not DB_PATH.exists():
        sys.exit(f"DuckDB file not found at {DB_PATH} -- run the dbt pipeline first.")

    con = duckdb.connect(str(DB_PATH), read_only=True)
    df = con.execute(
        "SELECT * FROM mart_species_grid_points_by_year ORDER BY species, year, lat, lon"
    ).df()
    con.close()

    missing = set(df["species"]) - set(SPECIES_META)
    if missing:
        sys.exit(
            f"SPECIES_META in this script is missing an entry for: {missing}. "
            "Add it before syncing, or these grid points won't have a slug to join on."
        )

    rows = []
    for _, r in df.iterrows():
        species = r["species"]
        _common_name, slug = SPECIES_META[species]
        rows.append({
            "slug": slug,
            "species": species,
            "year": _coerce(r["year"], "int"),
            "lat": _coerce(r["lat"], "float"),
            "lon": _coerce(r["lon"], "float"),
            "species_count": _coerce(r["species_count"], "int"),
        })
    return rows


def build_annual_temp_rows():
    """Read mart_annual_temp from DuckDB -- the year-by-year regional
    temperature series with a fitted trend line -- and shape it into
    Postgres rows. No network needed."""
    if not DB_PATH.exists():
        sys.exit(f"DuckDB file not found at {DB_PATH} -- run the dbt pipeline first.")

    con = duckdb.connect(str(DB_PATH), read_only=True)
    df = con.execute("SELECT * FROM mart_annual_temp ORDER BY year").df()
    con.close()

    rows = []
    for _, r in df.iterrows():
        rows.append({
            "year": _coerce(r["year"], "int"),
            "mean_annual_temp_c": _coerce(r["mean_annual_temp_c"], "float"),
            "fitted_temp_c": _coerce(r["fitted_temp_c"], "float"),
            "period": r["period"],
        })
    return rows


def _parse_database_url(database_url):
    from urllib.parse import urlparse
    parsed = urlparse(database_url)
    return {
        "user": parsed.username,
        "password": parsed.password,
        "host": parsed.hostname,
        "port": parsed.port or 5432,
        "database": parsed.path.lstrip("/"),
    }


def push_to_postgres(con, rows):
    """Push mart_range_shift_summary rows into species_range_shift, on an
    already-open connection (see main() -- both tables share one
    connection rather than reconnecting per table). Wrapped in one
    explicit transaction -- see push_year_points_to_postgres below for
    why that matters on Neon's pooled connection."""
    con.run("BEGIN")
    con.run(CREATE_TABLE_SQL)
    con.run("TRUNCATE TABLE species_range_shift")
    placeholders = ", ".join(f":{c}" for c in INSERT_COLUMNS)
    insert_sql = (
        f"INSERT INTO species_range_shift ({', '.join(INSERT_COLUMNS)}) "
        f"VALUES ({placeholders})"
    )
    for row in rows:
        con.run(insert_sql, **{c: row[c] for c in INSERT_COLUMNS})
    con.run("COMMIT")


def push_year_points_to_postgres(con, rows, batch_size=500):
    """Push mart_species_grid_points_by_year rows into
    species_grid_points_by_year, in batches of batch_size rows per
    INSERT instead of one row at a time.

    This used to insert one row per con.run() call. With 1000+ rows that
    was slow, and it broke against Neon's pooled connection: pg8000 only
    re-sends Bind+Execute (not a fresh Parse) when the exact same SQL
    text runs again, reusing the statement handle it parsed on the
    first call -- but Neon's pooler can move the session to a different
    backend Postgres process between statements, where that handle
    doesn't exist. Postgres then raises "unnamed prepared statement does
    not exist". Doing the whole push as one explicit transaction, in a
    handful of multi-row INSERTs instead of hundreds of single-row ones,
    avoids that."""
    con.run("BEGIN")
    con.run(YEAR_POINTS_CREATE_TABLE_SQL)
    con.run("TRUNCATE TABLE species_grid_points_by_year")
    for start in range(0, len(rows), batch_size):
        chunk = rows[start:start + batch_size]
        value_groups = []
        params = {}
        for i, row in enumerate(chunk):
            names = {c: f"{c}_{i}" for c in YEAR_POINT_INSERT_COLUMNS}
            value_groups.append(
                "(" + ", ".join(f":{names[c]}" for c in YEAR_POINT_INSERT_COLUMNS) + ")"
            )
            for c in YEAR_POINT_INSERT_COLUMNS:
                params[names[c]] = row[c]
        insert_sql = (
            f"INSERT INTO species_grid_points_by_year ({', '.join(YEAR_POINT_INSERT_COLUMNS)}) "
            f"VALUES {', '.join(value_groups)}"
        )
        con.run(insert_sql, **params)
    con.run("COMMIT")


def push_annual_temp_to_postgres(con, rows):
    """Push mart_annual_temp rows into annual_temp, on an already-open
    connection -- same one-transaction, single-table-truncate pattern as
    the two push functions above."""
    con.run("BEGIN")
    con.run(ANNUAL_TEMP_CREATE_TABLE_SQL)
    con.run("TRUNCATE TABLE annual_temp")
    placeholders = ", ".join(f":{c}" for c in ANNUAL_TEMP_INSERT_COLUMNS)
    insert_sql = (
        f"INSERT INTO annual_temp ({', '.join(ANNUAL_TEMP_INSERT_COLUMNS)}) "
        f"VALUES ({placeholders})"
    )
    for row in rows:
        con.run(insert_sql, **{c: row[c] for c in ANNUAL_TEMP_INSERT_COLUMNS})
    con.run("COMMIT")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--dry-run", action="store_true", help="skip the Postgres push")
    args = parser.parse_args()

    rows = build_rows()
    print(f"Built {len(rows)} rows from mart_range_shift_summary:")
    for row in rows:
        print(f"  - {row['slug']} ({row['species']}): "
              f"naive {row['naive_shift_km']:.1f} km {row['naive_shift_direction']}, "
              f"weighted {row['weighted_shift_km']:.1f} km {row['weighted_shift_direction']}")

    year_rows = build_year_point_rows()
    print(f"\nBuilt {len(year_rows)} rows from mart_species_grid_points_by_year "
          f"(sighting-density grid cells across all species/years).")

    annual_temp_rows = build_annual_temp_rows()
    print(f"\nBuilt {len(annual_temp_rows)} rows from mart_annual_temp "
          f"(year-by-year regional temperature series).")

    if args.dry_run:
        print("\n--dry-run: not connecting to Postgres.")
        return

    try:
        from dotenv import load_dotenv
    except ImportError:
        sys.exit("python-dotenv not installed -- pip install python-dotenv")
    load_dotenv(REPO_ROOT / ".env")

    database_url = os.environ.get("DATABASE_URL")
    if not database_url:
        sys.exit("DATABASE_URL not set -- check your .env file at the repo root.")

    # pure-Python driver (no compiled C extension) -- see api/app/db.py for
    # why psycopg2-binary was dropped in favor of this.
    import pg8000.native

    kwargs = _parse_database_url(database_url)
    con = pg8000.native.Connection(ssl_context=True, **kwargs)
    try:
        push_to_postgres(con, rows)
        print(f"\nSynced {len(rows)} species to Postgres (species_range_shift table).")

        push_year_points_to_postgres(con, year_rows)
        print(f"Synced {len(year_rows)} grid-cell rows to Postgres (species_grid_points_by_year table).")

        push_annual_temp_to_postgres(con, annual_temp_rows)
        print(f"Synced {len(annual_temp_rows)} rows to Postgres (annual_temp table).")
    finally:
        con.close()


if __name__ == "__main__":
    main()
