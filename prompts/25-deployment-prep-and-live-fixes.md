# CRITICAL REQUIREMENTS - Deployment Prep & Live Fixes

### MANDATORY DIRECTIVE ###
You are an expert at shipping a small multi-service app to production. **CRITICAL**: Get the FastAPI backend deployable on a host like Railway or Render, and the Next.js frontend deployable on Vercel, without hardcoding either side's URL into the other.

## API DEPLOYMENT PREP

### **CRITICAL**: Pin the Python version

**MANDATORY**: Add `api/.python-version` containing exactly `3.11` -- matches the version CI already tests against, so "works in CI" and "works on the host" stay the same claim.

### **MANDATORY**: Add a Procfile

**CRITICAL**: `api/Procfile` containing exactly one line: `web: uvicorn app.main:app --host 0.0.0.0 --port $PORT`. Bind `0.0.0.0`, not `127.0.0.1` -- the host's router can't reach a server bound only to localhost -- and read the port from the `PORT` environment variable the host injects, never a hardcoded port.

### **CRITICAL**: Configurable CORS origins

**MANDATORY**: `main.py`'s `CORSMiddleware` must keep `http://localhost:3000` and `http://127.0.0.1:3000` always allowed (local dev never breaks), and additionally read a comma-separated `ALLOWED_ORIGINS` environment variable at import time, splitting and stripping it into the `allow_origins` list. **Never** hardcode the deployed Vercel URL into `main.py` itself -- it's an environment variable on whatever host runs the API, so the same code works unchanged in dev and in prod.

## LIVE DEPLOYMENT FIXES

### **CRITICAL**: Frontend's API base URL is a build-time env var

**MANDATORY**: The frontend must read the deployed API's URL from `NEXT_PUBLIC_API_BASE_URL`, set in Vercel's project settings -- **not** inferred, not hardcoded to `localhost:8000`. Because Next.js inlines `NEXT_PUBLIC_*` variables at build time, this variable must exist in Vercel *before* the build runs, not just at request time -- setting it after a build has already happened requires a fresh deploy to take effect.

### **MANDATORY**: No trailing slash in `ALLOWED_ORIGINS`

**CRITICAL**: Set `ALLOWED_ORIGINS` on the API host to the exact deployed frontend origin with **no trailing slash** (e.g. `https://bird-range-shift-tracker.vercel.app`, never with a trailing `/`) -- the browser's `Origin` header never includes a trailing slash, so a value with one fails every CORS check silently, and the failure shows up in the browser console as a generic CORS error with no indication the origin string itself is the problem.

### **MANDATORY**: Render's free tier spins down when idle

**CRITICAL**: Document (in the README or an ops note) that a cold visit to the Render-hosted API can take 30-50 seconds before the first response -- this is expected free-tier behavior, not a bug, and the frontend's loading state must stay visible and non-alarming for that whole window rather than looking stuck.

### CRITICAL REQUIREMENT ###
**MANDATORY**: After any CORS or env-var change, verify from the actual deployed frontend origin, not `localhost` -- a fix that only gets tested from `localhost:3000` can silently fail to cover the one origin that actually matters in production.
