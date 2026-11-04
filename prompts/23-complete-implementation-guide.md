# CRITICAL REQUIREMENTS - Complete Implementation Guide

### MANDATORY DIRECTIVE ###
You are an expert software engineer. **CRITICAL**: Execute prompts 01 through 22 in exact numerical order, verifying between each step, to build the complete Bird Range-Shift Tracker.

## IMPLEMENTATION EXECUTION ORDER

### **CRITICAL**: Execute in this exact sequence:

1-2. Project structure and configuration
3. Data ingestion scripts
4-5. Staging models (GBIF, NASA POWER)
6-8. Intermediate models (binning, effort adjustment, binning-by-year)
9-13. Marts (centroids, shift, warming, summary, grid-points-by-year)
14. dbt schema tests
15. Postgres sync script
16-18. FastAPI backend (endpoints, db layer, tests)
19-20. Frontend foundation (API client, dashboard page)
21-22. Map visualization (base + animation, year slider)

### **MANDATORY**: Verification between every step

**CRITICAL**: After each dbt model: `dbt run --full-refresh` must build it with no errors. After the schema-tests prompt: `dbt test` must show zero `ERROR`. After the sync script: `python3 sync_to_postgres.py` must report both tables pushed with matching row counts. After the API prompts: `pytest` inside `api/` must pass fully. After the frontend prompts: `npx tsc --noEmit` and `npm run lint` inside `frontend/` must both produce no output.

### **MANDATORY**: Final manual smoke test

**CRITICAL**: Start both servers, open the dashboard, and click through every one of the six species: confirm the map loads, the shift animation plays, and the year slider reveals/hides points correctly with no "can't reach the API" errors and no browser console errors.

### **MANDATORY**: Known issues from the original build -- watch for these specifically

**CRITICAL**:
1. A `dbt` generic-test YAML syntax error (`arguments:` incorrectly nested under `accepted_values:`) breaks `dbt run` for the *entire* project -- fix is to remove the nested key, not just the one failing test
2. A Postgres connection-pooler-related read/write bug surfaces as intermittent, hard-to-reproduce errors (`KeyError` on an expected field, or a low-level row-parsing error) -- fix is a direct (non-pooled) connection string plus explicit column lists instead of post-hoc introspection
3. Installing Node/Python dependencies on a different OS/architecture than the one running the app corrupts native binaries -- always install dependencies on the machine that will actually run them

### CRITICAL REQUIREMENT ###
**MANDATORY**: Do not consider the project complete until every verification step above has passed, in order, in one sitting, on the machine that will actually be used for the demo.
