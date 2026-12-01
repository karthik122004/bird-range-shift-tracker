# CRITICAL REQUIREMENTS - Ingestion Reliability & Pytest Coverage

### MANDATORY DIRECTIVE ###
You are an expert Python engineer. **CRITICAL**: Make `fetch_nasa_power.py` honor the same "don't discard progress already collected" guarantee `fetch_gbif.py` already has per-year, then write pytest coverage proving both scripts keep that guarantee, and wire the tests into CI.

## USE CASE 2 COMPLIANCE (SRS)

### **CRITICAL**: The gap

**MANDATORY**: The SRS's Use Case 2 precondition names "the GBIF or NASA POWER API is slow, rate-limiting, or times out" explicitly for *both* data sources. `fetch_gbif.py` already retries per-year and keeps whatever years already succeeded. `fetch_nasa_power.py` did not -- one grid point exhausting its retries crashed the entire script and discarded every point already fetched that run.

### **MANDATORY**: Fix, one unit at a time, written as it goes

**CRITICAL**: Refactor `fetch_nasa_power.py` into a `run(grid_points=GRID_POINTS, out_path=OUT_PATH)` function (pulled out of `if __name__ == "__main__":` so tests can call it directly with a fake grid and a tmp output path -- never the real network or the real data file). Open the output CSV once, and inside the grid-point loop: `try` the fetch, `except requests.RequestException` to log and `continue` to the next point instead of letting the exception propagate; on success, write that point's rows and `f.flush()` immediately rather than batching every point's rows into one list and writing only at the end. A point that fails must not take any already-written point's rows down with it.

## PYTEST COVERAGE

### **CRITICAL**: Mock the network, not the retry logic

**MANDATORY**: In `tests/test_fetch_gbif.py` and `tests/test_fetch_nasa_power.py`, patch `requests.get` with a fake that raises `requests.exceptions.ConnectionError`/`Timeout` for the one point/year under test and returns a real-shaped fake response for the rest. Patch `time.sleep` to a no-op so retry backoff doesn't slow the suite down.

### **MANDATORY**: Required assertions

**CRITICAL**: For GBIF: a year whose later page fails after retries still returns the records its earlier page already gathered (not an empty list, not a raised exception); a single failing year inside a multi-year period doesn't remove the other years from the result. For NASA POWER: one grid point exhausting retries still leaves the other points' rows in the output, and the output file still exists with just a header when every point fails (`run()` returns, it never raises). Also assert NASA POWER's annual-average row (the `"...13"` month code) is dropped from every output row.

### **MANDATORY**: Wire into CI

**CRITICAL**: Add `data-pipeline/ingestion/__init__.py` (empty) so `tests/` can import `ingestion.fetch_gbif`/`ingestion.fetch_nasa_power` as a package, then add a `python -m pytest tests/ -v` step to `dbt-pipeline.yml`, **before** the `load_to_duckdb.py` step -- these are the only tests in that workflow that exercise ingestion logic at all; the rest of the job only ever touches the committed raw CSVs.

### CRITICAL REQUIREMENT ###
**MANDATORY**: Every test in both files must pass with zero live network access -- if a test's fake `requests.get` isn't hit for a particular call, that's a sign the code path under test isn't actually being exercised, not a passing test.
