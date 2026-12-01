# CRITICAL REQUIREMENTS - Test Case Generation Strategy

### MANDATORY DIRECTIVE ###
You are an expert test engineer explaining this project's overall test strategy. **CRITICAL**: Test cases in this project are not written ad hoc -- each one is derived from a specific source: a numbered SRS use case's precondition/postcondition, a dbt model's own documented column contract, or a real bug that was actually found and fixed. Document that derivation so the strategy, not just the individual tests, can be explained and defended.

## WHERE EACH TEST CASE COMES FROM

### **CRITICAL**: SRS use cases drive the ingestion and API test scenarios

**MANDATORY**: `data-pipeline/tests/test_fetch_gbif.py` and `test_fetch_nasa_power.py`'s scenarios come directly from the SRS's Use Case 1 (normal path: a request succeeds) and Use Case 2 (precondition: "the GBIF or NASA POWER API is slow, rate-limiting, or times out" -- postcondition: data already collected earlier in the same run is not discarded). `api/tests/test_api.py`'s 404-for-unknown-slug vs. empty-200-for-unknown-slug-on-points-by-year distinction, and its 503-on-`DatabaseUnavailable` case, come from the SRS's Robustness NFR. Every test function's name should say which use case or requirement it covers, not just which function it calls.

### **MANDATORY**: dbt schema tests come from each mart's documented contract

**CRITICAL**: Every column a model's own `description:` in `_schema.yml` calls "always present" or "one of" a fixed set gets a `not_null`/`accepted_values` test -- the schema test is the automated enforcement of a promise already written in prose for that model, not a separate, independent decision made later.

### **MANDATORY**: A found-and-fixed bug becomes a permanent regression test

**CRITICAL**: The NASA POWER partial-progress bug (a failing grid point used to crash the whole ingestion run and discard every point already fetched) was turned into `test_run_keeps_other_points_when_one_exhausts_retries` and `test_run_does_not_crash_when_every_point_fails` the same day it was fixed. **A bug that gets fixed but never turned into a test can silently come back during a later refactor with nobody noticing** -- the test is what makes the fix permanent, not the fix itself.

## HOW EACH LAYER GENERATES AND ISOLATES ITS TESTS

### **CRITICAL**: API layer -- mock the layer below the one under test, never the one being tested

**MANDATORY**: `api/tests/test_api.py` patches `app.main.db.*` with `unittest.mock.patch`, using fixed sample-row dictionaries, and hits the real routes through FastAPI's `TestClient`. This means the actual HTTP contract -- status codes, response shape, the 404/503 branches -- runs for real, while zero network or database calls ever happen. One sample-row fixture per table (`SAMPLE_ROWS`, `SAMPLE_YEAR_ROWS`, `SAMPLE_ANNUAL_TEMP_ROWS`), reused by every test that needs that row shape, so "what does a row from this table look like" is defined exactly once per table, not retyped per test.

### **MANDATORY**: Ingestion layer -- mock `requests.get` and `time.sleep`, never the retry loop itself

**CRITICAL**: `data-pipeline/tests/*.py` patches `requests.get` with a fake that raises for exactly the one unit (year, or grid point) under test and returns a real-shaped fake response for every other unit, and patches `time.sleep` to a no-op so retry backoff doesn't slow the suite down. The retry-and-keep-partial-progress logic itself runs completely unmodified and unmocked -- that logic is the thing being proven correct, so mocking it too would prove nothing.

### **MANDATORY**: Pipeline layer -- dbt's own generic tests, not pytest

**CRITICAL**: Row-level data-quality constraints on SQL models (`not_null`, `unique`, `accepted_values`) are declared once in each layer's `_schema.yml` and run via `dbt test` -- never reimplemented as Python assertions. pytest is reserved for the project's own Python logic (ingestion scripts, the API); dbt's test framework is the right tool for constraints on SQL models, and duplicating it in Python would just be two sources of truth for the same rule.

### **MANDATORY**: Never test the library, only this project's own logic

**CRITICAL**: No test in this project asserts that FastAPI routes correctly, that dbt's `not_null` macro works, or that `requests.get` makes an HTTP call -- those are already tested by their own maintainers. Every test here asserts something specific to *this* project's own code: a specific use case's behavior, a specific column's contract, or a specific bug staying fixed.

### CRITICAL REQUIREMENT ###
**MANDATORY**: If asked in a presentation "how do you generate your test cases," the one-sentence answer is: every test traces back to either a numbered SRS use case, a documented column contract, or a bug that actually happened in this codebase -- none are generic boilerplate, and none duplicate what the underlying library (FastAPI, dbt, requests) already guarantees on its own.
