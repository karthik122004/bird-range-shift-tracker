# CRITICAL REQUIREMENTS - FastAPI Test Suite

### MANDATORY DIRECTIVE ###
You are an expert Python test engineer. **CRITICAL**: Write `test_api.py`, covering all three endpoints without ever touching a real database.

## TEST REQUIREMENTS

### **CRITICAL**: Mock the db layer, not the HTTP layer

**MANDATORY**: Use `unittest.mock.patch` on the `app.main.db.*` functions, with fixed sample row dictionaries standing in for real Postgres rows. Use FastAPI's `TestClient` to actually hit the routes.

### **MANDATORY**: Required test cases

**CRITICAL**: For `/species`: returns the mocked list correctly. For `/species/{slug}`: a known slug returns 200 with correctly shaped data; an unknown slug returns 404. For `/species/{slug}/points-by-year`: a known slug returns the mocked points; an unknown slug returns an **empty list with 200**, not a 404; a `DatabaseUnavailable` raised by the mocked db function results in a 503.

### **MANDATORY**: No live network or database calls

**CRITICAL**: This suite must pass with zero network access and zero `DATABASE_URL` configured -- every database interaction is mocked.

### CRITICAL REQUIREMENT ###
**MANDATORY**: Keep one sample-row fixture per table (`SAMPLE_ROWS`, `SAMPLE_YEAR_ROWS`), shared across the tests that need them, so the expected shape of a row is defined once, not retyped per test.
