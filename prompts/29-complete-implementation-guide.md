# CRITICAL REQUIREMENTS - Complete Implementation Guide

### MANDATORY DIRECTIVE ###
You are an expert software engineer. **CRITICAL**: Execute prompts 01 through 22, then 23 through 28, in exact numerical order, verifying between each step, to build the complete Bird Range-Shift Tracker as it exists today -- not just the original from-scratch core. This prompt, 29, is the guide itself, placed last because it synthesizes and verifies everything that comes before it rather than building anything new.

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
23. CI pipeline (GitHub Actions, all three services) + the accepted_values test-syntax fix
24. Ingestion reliability fix (NASA POWER partial progress) + pytest coverage, wired into CI
25. Deployment prep (CORS/Procfile/Python version) + the live deployment fixes
26. Year-by-year regional warming trend (new mart, new endpoint, third synced Postgres table)
27. Dashboard layout update + species detail components (fact card, about section, comparison chart, warming chart, projection marker, OG image)
28. Test-case generation strategy -- documents the testing already written in 14, 18, 24, and 26; adds no new code of its own, but still read it before calling the build done

### **MANDATORY**: Verification between every step

**CRITICAL**:
- After each dbt model (steps 1-13, and again after 26 adds one more): `dbt run --full-refresh` must build it with no errors.
- After the schema-tests prompt (14), and again after 26 adds a mart's schema tests: `dbt test` must show zero `ERROR`.
- After the sync script (15), and again after 26 adds a third table: `python3 sync_to_postgres.py --dry-run` must report every table's row count, the new one included.
- After the API prompts (16-18), and again after 26 adds an endpoint: `pytest` inside `api/` must pass fully, with no `DATABASE_URL` set.
- After the frontend prompts (19-22), and again after 27: `npx next build`, then `npx tsc --noEmit`, then `npm run lint`, all inside `frontend/`, must each produce no errors -- **in that order**, build before typecheck (see known issue 4 below).
- After 23: don't just confirm the YAML parses -- push a throwaway commit and confirm all three GitHub Actions workflows (api-tests, dbt-pipeline, frontend-checks) actually go green.
- After 24: `python -m pytest tests/ -v` inside `data-pipeline/` must pass fully, with zero live network calls (every `requests.get` is mocked).
- After 25: confirm `ALLOWED_ORIGINS` and `NEXT_PUBLIC_API_BASE_URL` are actually set on the real hosts (Render/Vercel), not just present in a local `.env` file -- a build-time variable that's missing on the host fails silently as a browser CORS error, not as a build error, so this is easy to think is done when it isn't.

### **MANDATORY**: Final manual smoke test

**CRITICAL**: Start both servers (or open the deployed URLs), open the dashboard, and click through every one of the six species: confirm the map loads, the shift animation plays, the year slider reveals/hides points correctly, the species fact card and photo render, the warming-trend chart loads its own data independently of the selected species, and the species-comparison chart updates as species are toggled on and off -- all with no "can't reach the API" errors and no browser console errors. Also load the bare root URL's link-preview image (the Open Graph image) and confirm it renders without needing the live API at all, since it's generated at build time.

### **MANDATORY**: Known issues -- watch for these specifically

**CRITICAL**:
1. **Superseded -- do not follow this as originally written.** This step originally said a `dbt` generic-test YAML syntax error came from `arguments:` being nested under `accepted_values:`, and that the fix was to remove the nested key. **That direction is now wrong.** The current dbt version deprecates the *bare* form (`accepted_values:` directly followed by `values: [...]`) and requires the nested form instead:
   ```yaml
   - accepted_values:
       arguments:
         values: ['earlier', 'recent']
   ```
   See prompt 23 for the real fix commit. If a schema test already has `arguments:` nested under it, **leave it alone** -- removing it reintroduces the deprecation warning this project already fixed once.
2. A Postgres connection-pooler-related read/write bug surfaces as intermittent, hard-to-reproduce errors (`KeyError` on an expected field, or a low-level row-parsing error) -- fix is a direct (non-pooled) connection string plus explicit column lists instead of post-hoc introspection
3. Installing Node/Python dependencies on a different OS/architecture than the one running the app corrupts native binaries -- always install dependencies on the machine that will actually run them
4. `next build` must run before `npx tsc --noEmit` on a clean checkout -- it's what generates `next-env.d.ts` and the typed-route globals (e.g. `LayoutProps`) that `app/layout.tsx` depends on; a bare `tsc --noEmit` first fails with no code actually wrong (see prompt 23)
5. `NEXT_PUBLIC_API_BASE_URL` is inlined into the frontend at **build** time, not request time -- setting or changing it in Vercel after a build has already happened does nothing until a fresh deploy runs (see prompt 25)
6. `ALLOWED_ORIGINS` on the API host must have no trailing slash on the frontend's origin -- a browser's `Origin` header never has one, so a value with a trailing slash fails every CORS check silently, with no indication in the error that the origin string itself is the problem (see prompt 25)

### CRITICAL REQUIREMENT ###
**MANDATORY**: Do not consider the project complete until every verification step above has passed, in order, in one sitting, on the machine that will actually be used for the demo -- "complete" means prompts 01-22 and 23-27 all verified end to end (28 is documentation, not a build step), not just the original 22-prompt core.
