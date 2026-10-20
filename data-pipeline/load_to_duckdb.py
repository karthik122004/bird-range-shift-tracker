"""
Land the raw GBIF and NASA POWER CSVs into a local DuckDB file.

This is the "Store it" step from the root README -- raw data goes in
almost exactly as fetched (plus a period/source tag), no cleaning or
typing decisions here. That's dbt staging's job, next.
"""

import re
from pathlib import Path

import duckdb

BASE = Path(__file__).parent
DB_PATH = BASE / "bird_range_shift.duckdb"
RAW_GBIF = BASE / "data" / "raw" / "gbif"
RAW_NASA_POWER = BASE / "data" / "raw" / "nasa_power"

con = duckdb.connect(str(DB_PATH))

# --- raw_gbif_occurrences: all six species/period CSVs stacked, tagged
# with which period and source file each row came from
con.execute("DROP TABLE IF EXISTS raw_gbif_occurrences")
first = True
for csv_path in sorted(RAW_GBIF.glob("*.csv")):
    if csv_path.name == "_counts.csv":
        continue
    m = re.match(r".+_(earlier|recent)\.csv$", csv_path.name)
    if not m:
        print(f"skipping unrecognized file: {csv_path.name}")
        continue
    period = m.group(1)
    query = f"""
        SELECT *, '{period}' AS period, '{csv_path.name}' AS source_file
        FROM read_csv_auto('{csv_path.as_posix()}', all_varchar=true)
    """
    if first:
        con.execute(f"CREATE TABLE raw_gbif_occurrences AS {query}")
        first = False
    else:
        con.execute(f"INSERT INTO raw_gbif_occurrences {query}")

# --- raw_gbif_counts: true total vs. kept, per species/period (the
# effort-correction step needs this)
con.execute("DROP TABLE IF EXISTS raw_gbif_counts")
con.execute(
    f"CREATE TABLE raw_gbif_counts AS "
    f"SELECT * FROM read_csv_auto('{(RAW_GBIF / '_counts.csv').as_posix()}', all_varchar=true)"
)

# --- raw_nasa_power_temp: regional monthly temperature grid
con.execute("DROP TABLE IF EXISTS raw_noaa_temp")  # drop old pre-rename table if still present
con.execute("DROP TABLE IF EXISTS raw_nasa_power_temp")
con.execute(
    f"CREATE TABLE raw_nasa_power_temp AS "
    f"SELECT * FROM read_csv_auto('{(RAW_NASA_POWER / 'regional_monthly_temp.csv').as_posix()}', all_varchar=true)"
)

print("Row counts:")
for table in ["raw_gbif_occurrences", "raw_gbif_counts", "raw_nasa_power_temp"]:
    n = con.execute(f"SELECT COUNT(*) FROM {table}").fetchone()[0]
    print(f"  {table}: {n}")

print("\nrows per species/period (should be 5100 x 6):")
for row in con.execute(
    "SELECT species, period, COUNT(*) FROM raw_gbif_occurrences GROUP BY 1, 2 ORDER BY 1, 2"
).fetchall():
    print(f"  {row}")

print(f"\nWrote {DB_PATH}")
con.close()
