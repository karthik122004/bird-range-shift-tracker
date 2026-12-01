# CRITICAL REQUIREMENTS - Year-by-Year Regional Warming Trend

### MANDATORY DIRECTIVE ###
You are an expert dbt and FastAPI developer. **CRITICAL**: Add a new mart, endpoint, and Postgres table that expose the *year-by-year* regional temperature series with a fitted trend line -- the row-level companion to the two-period summary (`earlier_mean_temp_c`/`recent_mean_temp_c`) already embedded in every species response.

## DBT MART

### **MANDATORY**: `mart_annual_temp.sql`

**CRITICAL**: Group `stg_nasa_power_temp` by `year` to get `mean_annual_temp_c`, then compute `regr_slope`/`regr_intercept` of `mean_annual_temp_c` on `year` across all years in a separate CTE, and cross-join that single-row trend back onto every year to get `fitted_temp_c = slope * year + intercept`. Label each year's `period` as `'earlier'` (1995-2005), `'recent'` (2015-2025), or `'gap'` (everything else) with a `case` expression.

### **CRITICAL**: This duplicates `mart_regional_warming.sql`'s trend calculation on purpose

**MANDATORY**: DuckDB has no cross-model CTE reuse, so the same `regr_slope`/`regr_intercept` logic must be recomputed here independently rather than imported. Leave a comment saying so, and **if the trend calculation ever changes, it must change in both models** -- otherwise the fitted line shown here and the slope/correlation shown elsewhere will quietly disagree.

### **MANDATORY**: Schema tests

**CRITICAL**: `year` -- `not_null` + `unique`. `mean_annual_temp_c` -- `not_null`. `period` -- `not_null` + `accepted_values` with `arguments: values: ['earlier', 'recent', 'gap']` (three values here, not two -- this model has years outside both sampling periods, unlike every earlier `accepted_values` test in this project).

## FASTAPI ENDPOINT

### **CRITICAL**: `GET /regional-warming/by-year`

**MANDATORY**: Not species-specific and not one of the SRS's numbered use cases -- built to power a chart, not a requirement. Response model `AnnualTempSeries { points: List[AnnualTempPoint] }`, each point `{ year: int, mean_annual_temp_c: float, fitted_temp_c: float, period: str }`. Calls a new `db.get_annual_temp()` that takes no slug (unlike every other db function in this file) and returns all years, ordered by `year`. A `DatabaseUnavailable` from the db layer must become a 503, matching every other endpoint's error contract.

### **MANDATORY**: Test both the happy path and the 503

**CRITICAL**: Mock `app.main.db.get_annual_temp` with a small fixed sample-rows list (one row per period, including one `'gap'` row) and assert the response echoes it back correctly, including the `'gap'` period surviving round-trip. Separately mock it to raise `DatabaseUnavailable` and assert a 503.

## POSTGRES SYNC

### **MANDATORY**: A third synced table

**CRITICAL**: Add `annual_temp` to `sync_to_postgres.py` alongside the two existing synced tables, following their exact pattern: a `CREATE TABLE IF NOT EXISTS` with `year integer PRIMARY KEY` (one row per calendar year is the natural key -- nothing else to key on), a `build_annual_temp_rows()` that reads `mart_annual_temp` from the read-only DuckDB connection, and a `push_annual_temp_to_postgres()` that runs inside the same one-transaction `BEGIN`/`TRUNCATE`/insert-loop/`COMMIT` pattern as the others. Call both from `main()`, printing a row count the same way the other two tables do, and make sure `--dry-run` still builds and prints this table's rows without opening a Postgres connection.

### CRITICAL REQUIREMENT ###
**MANDATORY**: Run `dbt test` after writing the new schema tests and `python sync_to_postgres.py --dry-run` after wiring in the new table -- each is cheap and each catches a different class of mistake (a bad `accepted_values` list vs. a broken row-shaping function) before either touches the real pipeline or the real database.
