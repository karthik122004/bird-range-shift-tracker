# Data Pipeline (Person A)

Ingestion, DuckDB, and dbt live here. See the root `README.md` for the
full project plan, tech stack, and timeline.

## Setup

```bash
python -m venv venv
source venv/bin/activate   # or venv\Scripts\activate on Windows
pip install -r requirements.txt
```

## Week 1 goal

Confirm both data sources work for one species/region before
expanding scope:

```bash
python ingestion/fetch_gbif.py
python ingestion/fetch_noaa.py
```

Both should print real data with no errors. Register a free GBIF
account this week too (gbif.org) — the search endpoint used here is
fine for small pulls, but GBIF asks you to switch to their async
download API once a query would take more than ~15 minutes.

## Next steps (don't start these until Week 1 is solid)

- Land fetched data into a local `bird_range_shift.duckdb` file
- Run `dbt init` inside `dbt/` with the `duckdb` adapter selected
- Build staging models, then marts (see root README's 10-week plan)

Tip: install the "DuckDB" extension (by ChuckJonas) in VS Code to
browse the `.duckdb` file's tables visually as you go.
