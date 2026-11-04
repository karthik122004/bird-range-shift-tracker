# CRITICAL REQUIREMENTS - Postgres Sync Script

### MANDATORY DIRECTIVE ###
You are an expert Python/data engineer. **CRITICAL**: Write `sync_to_postgres.py`, the single script that pushes the two small, final dbt output tables from local DuckDB to hosted Neon Postgres.

## SCRIPT REQUIREMENTS

### **CRITICAL**: Driver choice

**MANDATORY**: Use `pg8000` (pure Python, no compiled C extension), not `psycopg2` -- `psycopg2-binary`'s compiled wheels can hit broken-dylib errors depending on the machine's OS/architecture; a pure-Python driver avoids that whole class of problem.

### **MANDATORY**: Two tables, one connection

**CRITICAL**: Read `mart_range_shift_summary` into `species_range_shift`, and `mart_species_grid_points_by_year` into `species_grid_points_by_year`, both pushed over one shared `pg8000.native.Connection` rather than reconnecting per table.

### **MANDATORY**: Single source of truth per table

**CRITICAL**: Define each table's column name, Postgres type, and Python coercion kind once, as a list of tuples, and build `CREATE TABLE`, `INSERT`, and row-shaping logic from that same list -- so the three can never drift out of sync.

### **MANDATORY**: Explicit transactions, batched inserts

**CRITICAL**: Wrap each table's full push (`CREATE TABLE IF NOT EXISTS`, `TRUNCATE`, inserts) in one explicit `BEGIN`/`COMMIT`. For the grid-points table (over a thousand rows), insert in batches of several hundred rows per statement, not one row per round trip -- both for speed and because a pooled Postgres connection can silently move the session to a different backend between statements, which breaks a cached prepared-statement handle from a single-row-at-a-time loop ("unnamed prepared statement does not exist").

### **MANDATORY**: Re-runnable by design

**CRITICAL**: Every run must `TRUNCATE` and fully re-insert -- no incremental/append logic. Re-running after any dbt rebuild must always be safe and idempotent.

### CRITICAL REQUIREMENT ###
**MANDATORY**: Support a `--dry-run` flag that builds and prints row counts from DuckDB without ever opening a Postgres connection, so the DuckDB-reading half of this script can be verified without needing live database credentials.
