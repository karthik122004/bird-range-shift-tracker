# CRITICAL REQUIREMENTS - FastAPI Database Access Layer

### MANDATORY DIRECTIVE ###
You are an expert Python backend developer. **CRITICAL**: Build `db.py`, the only file in the API allowed to talk to Postgres directly.

## DATA ACCESS REQUIREMENTS

### **CRITICAL**: Connection pattern

**MANDATORY**: A `_connect()` helper opens one fresh `pg8000.native.Connection` per call, wrapping connection failures as a `DatabaseUnavailable` exception. Every query function opens its own connection and closes it in a `finally` block -- no shared or module-level connection across requests.

### **MANDATORY**: Explicit column lists, not connection introspection

**CRITICAL**: Each query function must build its result dict from a **fixed, explicit list of column names matching that query's own SELECT clause** -- never by reading the column names back from the database connection after the query runs. Post-hoc column introspection proved unreliable under concurrent requests against a pooled connection, intermittently returning an empty or misaligned column list and causing a `KeyError` on whatever field got looked up first.

### **MANDATORY**: Three functions

**CRITICAL**:
- `get_all_species()` -- selects `slug, species, common_name`, returns a list of dicts
- `get_species_by_slug(slug)` -- selects the full, explicitly-named column list from `species_range_shift`, returns `None` if no row matches
- `get_species_grid_points_by_year(slug)` -- selects `year, lat, lon, species_count` from `species_grid_points_by_year`, returns an empty list if no rows match (never raises for an unknown slug)

### CRITICAL REQUIREMENT ###
**MANDATORY**: Every `pg8000.native.Error` raised by any query must be caught and re-raised as `DatabaseUnavailable` -- the API layer above this file must never see a raw driver exception.
