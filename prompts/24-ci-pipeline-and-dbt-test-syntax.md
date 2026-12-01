# CRITICAL REQUIREMENTS - CI Pipeline & dbt Test Syntax

### MANDATORY DIRECTIVE ###
You are an expert DevOps engineer. **CRITICAL**: Add GitHub Actions CI for all three parts of the project (API, frontend, dbt pipeline), and fix a dbt schema-test syntax warning so `dbt test` keeps passing cleanly.

## DBT TEST SYNTAX

### **CRITICAL**: Wrap generic test config in `arguments:`

**MANDATORY**: Every `accepted_values` test in `staging/_schema.yml`, `intermediate/_schema.yml`, and `marts/_schema.yml` must be written as:
```yaml
- accepted_values:
    arguments:
      values: ['earlier', 'recent']
```
not the older bare-key form (`accepted_values:` directly followed by `values: [...]`) -- the current dbt version emits a deprecation warning on the bare form and will remove it in a future release.

## CI WORKFLOWS

### **MANDATORY**: Three separate, path-scoped workflows

**CRITICAL**: Create `.github/workflows/api-tests.yml`, `.github/workflows/dbt-pipeline.yml`, and `.github/workflows/frontend-checks.yml`. Each one triggers on `push`/`pull_request` to `main`, scoped with `paths:` to only its own directory plus its own workflow file -- a frontend-only change must not re-run the dbt pipeline job, and vice versa.

### **CRITICAL**: api-tests.yml

**MANDATORY**: `actions/setup-python@v5` at `3.11`, pip-cache keyed on `api/requirements.txt`, `pip install -r requirements.txt`, then `python -m pytest -v` from the `api` working directory. No `DATABASE_URL` and no network access -- `test_api.py` mocks the db layer entirely.

### **CRITICAL**: dbt-pipeline.yml

**MANDATORY**: `actions/setup-python@v5` at `3.11`, `pip install -r requirements.txt`, then: load the committed raw CSVs under `data-pipeline/data/raw/` into DuckDB with `load_to_duckdb.py` (no GBIF/NASA POWER network calls in CI), `dbt run --full-refresh`, then `dbt test`. Finish with `python sync_to_postgres.py --dry-run` to validate the sync logic's row-shaping without a real `DATABASE_URL` or network call.

### **MANDATORY**: frontend-checks.yml

**CRITICAL**: `actions/setup-node@v4` at Node `22`, npm-cache keyed on `package-lock.json`, `npm ci`, then `npm run lint`. **Run `npx next build` before `npx tsc --noEmit`, not after** -- `next build` is what generates `next-env.d.ts` and `.next/types/` (the typed-route globals, e.g. `LayoutProps`, that `app/layout.tsx` depends on), so a bare `tsc --noEmit` on a clean checkout fails without it first. Running the build also doubles as a real production-build check, and keeping `tsc --noEmit` as its own explicit step (not folded into the build) means a future `typescript.ignoreBuildErrors: true` in `next.config.ts` can't silently hide a real type error from CI.

### **CRITICAL**: README badges

**MANDATORY**: Add one status badge per workflow near the top of `README.md`, each linking to that workflow's Actions page.

### CRITICAL REQUIREMENT ###
**MANDATORY**: After writing each workflow, trace through what a clean checkout would actually do in dependency order -- the frontend workflow in particular will fail on a bare `tsc --noEmit` until `next build` is proven to run first.
