# Bird Range-Shift Tracker — Project Explainer & Technical Plan

[![API tests](https://github.com/karthik122004/bird-range-shift-tracker/actions/workflows/api-tests.yml/badge.svg)](https://github.com/karthik122004/bird-range-shift-tracker/actions/workflows/api-tests.yml)
[![Data pipeline (dbt)](https://github.com/karthik122004/bird-range-shift-tracker/actions/workflows/dbt-pipeline.yml/badge.svg)](https://github.com/karthik122004/bird-range-shift-tracker/actions/workflows/dbt-pipeline.yml)
[![Frontend checks](https://github.com/karthik122004/bird-range-shift-tracker/actions/workflows/frontend-checks.yml/badge.svg)](https://github.com/karthik122004/bird-range-shift-tracker/actions/workflows/frontend-checks.yml)

> This file is the original planning-time pitch and build plan. For the real SRS use cases/NFRs, a dated log of bugs and requirement gaps found during development, and how the system's results were actually verified, see [`context/`](./context/). For the AI-assisted build prompts, see [`prompts/`](./prompts/).

## The problem, in one sentence

As the world warms, many bird species are quietly moving — shifting where they live to find weather they can survive in — and there's no easy, visual way to see who's moving, how far, and how fast.

## Why this matters

Imagine a conservation group buys and protects a patch of forest specifically to save a certain bird species, because that's where the bird lives today. Ten years later, the bird has moved north because it got too warm where it used to live — and the protected land isn't protecting that bird anymore. It's protecting empty forest.

This actually happens, and it's a real problem conservation groups deal with. The National Audubon Society studies exactly this — tracking how bird ranges shift as the climate changes — because it directly shapes where they spend limited conservation money and effort. We're building a smaller, working version of that same idea: pick some bird species, measure how their range has moved over time, and show it clearly on a map.

It's also a strong project for us personally. It's real data engineering work — the kind of thing data analyst and analytics engineer jobs actually involve — and it's something we can explain confidently in an interview, because we're designing the hard part ourselves instead of following a tutorial.

## The five steps, explained simply

**1. Pull the data**
We need two things: records of where birds have actually been seen, and records of how warm each area has gotten over time.
- Bird sightings come from **GBIF**, a free public database that collects millions of bird sightings logged by birdwatchers worldwide (often through apps like eBird), each one tagged with a location and a date.
- Temperature data comes from **NASA POWER**, a free public NASA API that tracks how much each region has warmed over the decades (used in place of NOAA's own climate API, which requires an account and only covers specific weather-station locations rather than arbitrary coordinates).

Think of this step as collecting two giant stacks of index cards: one stack says "this bird was seen at this spot on this date," the other says "this area is this many degrees warmer than it was 30 years ago."

**2. Store it**
Once we've pulled all that data, we need somewhere to put it — a database, which is basically a big, organized filing cabinet a computer can search through instantly instead of us flipping through paper. This step is just: take the two stacks of index cards from step 1, and file them properly so nothing gets lost or duplicated.

**3. Transform it — the actual "brain" of the project**
This is where raw data turns into an actual answer. For each bird species, we:
- Look at everywhere it was seen in an *earlier* time period (say, the 1990s–2000s), and find the "center" of all those locations — basically, if you put a pin on a map for every sighting, this is the point sitting roughly in the middle of that cluster of pins.
- Do the same thing for a *recent* time period (say, the last 10 years).
- Measure the distance and direction between those two center points. That's the "range shift" — literally, how far the bird's typical location has moved, and which way.

Where does the temperature data fit in? We don't calculate a separate warming number for each species or each specific spot a bird was seen. We calculate exactly one number for the whole region: how much the average temperature there rose between the earlier period and the recent period, plus the overall trend line across all the years in between. That one regional number gets attached next to every species' shift distance and direction in the final results, so a reader can see both side by side — "the region warmed by this much" next to "this species moved this far, in this direction." That's a side-by-side comparison for a reader to draw their own conclusion from, not a statistical test proving the warming caused any specific bird's movement. Building that kind of per-location test would mean breaking the temperature data out by grid cell instead of averaging it across the whole region — a reasonable next step, but more than this project's scope needed.

**4. Serve it**
Once we've calculated the range shift for every species, the map (step 5) needs a way to actually ask for that information. This is what an **API** does — think of it like a restaurant counter. The map doesn't need to know how the kitchen (the database and all our calculations) works. It just walks up to the counter and says "give me the range-shift data for the Baltimore Oriole," and the counter hands back the answer. This keeps the "brains" of the project separate from the "face" of it, which makes both easier to build and fix independently.

**5. Show it**
Finally, the payoff: a website with an interactive map. You pick a species, and the map shows where it used to cluster, then animates — like a time-lapse — to show where it clusters now. Seeing the shift visually lands a lot harder than reading a number in a table.

## Tech stack

| Layer | Tool | Why |
|---|---|---|
| Data sources | GBIF (bird occurrences) + NASA POWER (climate data) | Free, public, no approval process |
| Ingestion | Python scripts | Fetch, paginate, retry, dedupe |
| Compute + transform | DuckDB + dbt | Does the heavy lifting — raw storage, staging, marts — with no hosting cost or storage cap to worry about |
| Automation | GitHub Actions, scheduled | Runs in the cloud on its own schedule, whether or not anyone's laptop is on. Free and unmetered on a public repo. Does a full data refresh each run rather than persisting state between runs — simpler, and fast enough at this data size |
| Serving database | Hosted Postgres — small marts table only | Still deciding between Neon (default pick — same Postgres, scales to zero, zero code changes) and Supabase (already familiar from past projects). Only the final, small results table lives here — not the raw data |
| API | FastAPI (Python) | Serves the computed range-shift data as JSON |
| Frontend/dashboard | Next.js + TypeScript, with Leaflet for the map | Already familiar; Leaflet is free and needs no API key |
| Testing | pytest + dbt tests | Covers the Python code and the data layer, respectively |

The heavy computation (DuckDB) and the serving layer (hosted Postgres) are deliberately split: DuckDB handles the actual raw data and calculations for free with no size limit, and only the small, final results table — a few hundred to a few thousand rows — gets pushed to the hosted database the API actually queries. Nothing here is a brand-new tool across the board either way — the frontend and (optionally) the serving database reuse what's already known, so the learning curve is concentrated on the genuinely new pieces: dbt, DuckDB, FastAPI, and the GBIF data source.

## Do we need machine learning?

No — not for the core project, and that's on purpose. What we're actually calculating (where a bird's typical location was, where it is now, how far it moved) is straightforward math on data we already have. Nothing needs to be "trained" the way an AI model does. Keeping it this way is what keeps the project realistic for three months.

There's an optional stretch goal if we're ahead of schedule: instead of only showing where birds *have* been seen, a model could predict where a bird *could* live now, based on temperature, elevation, and rainfall — a richer but more time-consuming thing to build. We'd only attempt this after the core pipeline works, not before.

## The honest challenges — things we need to solve, not ignore

**More birdwatchers today than in the 1990s.** This is the trickiest part of the whole project. Way more people log bird sightings now than 20–30 years ago, mostly because phone apps made it effortless. If we're not careful, it'll *look* like birds are showing up everywhere more often — when really, it's just that more people are watching. We have to correct our numbers for this, or the whole result is misleading. It's a solvable problem, but it's real thinking work, not just running a script.

**Deciding exactly what "moved" means.** "Center of all the sightings" is the simple version of measuring range shift. There are more precise (and more complex) ways to do it. We'll start simple and go deeper if we have time left over.

**Showing warming next to movement isn't the same as proving one caused the other.** We report one regional warming number alongside each species' shift so a reader can compare them, but we don't run a statistical test linking the two — that would require breaking the temperature data out by location instead of averaging it across the whole region. Worth being upfront about this so the report doesn't claim a stronger result than the data actually supports.

**Keeping scope realistic.** This is buildable by the three of us in about 3 months — but only if we start with a small, focused set (a handful of well-recorded species in one region) before trying to cover everything. Trying to do all of North America and every species on day one is how projects like this stall out.

## What saying yes means

- We're using free, public data (GBIF and NASA POWER) — no cost, no approval process to wait on.
- Each of us owns a layer: one person on data collection and the core calculations, one on the API, one on the map and website — with all three of us agreeing on the shared plan from week one so nobody's stuck waiting on someone else.
- Realistic time commitment: roughly 7–8 hours a week each, spread across the semester.

## The 10-week build plan, plus a 2-week buffer

2.5 months of building (10 weeks), then 2 weeks reserved purely for integration, demo prep, and cleanup — not new features.

### Weeks 1–10 — parallel build tracks

| Week | Person A — Data Engineering | Person B — Backend/API | Person C — Frontend/Dashboard |
|---|---|---|---|
| 1 | Spike: confirm GBIF query patterns for target species/region, pull a sample, check NASA POWER data format | Draft the API contract with the team — endpoint list + example JSON responses, using fake data | Scaffold Next.js project, wire up Leaflet, get a static map with one hardcoded pin rendering |
| 2 | Build GBIF ingestion v1 for one species; land raw data in DuckDB; share the raw table schema with the team | Scaffold FastAPI; implement one endpoint returning hardcoded mock data matching the agreed contract | Build page layout: species dropdown, time-period toggle, wired to Person B's mocked endpoint |
| 3 | Add NASA POWER ingestion script; add retry/error handling; write pytest tests for ingestion | Add `/species` list and `/regions` endpoints, still mocked or lightly connected to A's early table | Plot occurrence dots on the map using mock/sample data |
| 4 | Expand ingestion to full species list + region; pull effort/observation-count data needed for bias correction | Connect endpoints to A's real raw tables; handle "data not ready yet" gracefully | Build the centroid + shift-arrow visualization — the core visual payoff |
| 5 | Build dbt staging models (clean/type raw data) | Add input validation and error handling (bad species ID, missing data) | Wire in real API responses as B connects to real data; handle loading/empty/error states |
| 6 | Build dbt intermediate models — bin by period + grid cell, apply effort-adjusted density | Write pytest test suite for the API | Build the animated time-slider transition — the "wow" demo moment, worth extra time |
| 7 | Build dbt marts model — compute centroid per species/period, shift vector, join to warming trend | Switch endpoints to read from A's marts tables instead of raw data | Add species list/search page, styling pass |
| 8 | Add dbt tests; set up GitHub Actions to run ingestion + dbt on a schedule | Add any secondary endpoints the dashboard needs (e.g. "top species by shift") | Build a summary view using B's summary endpoint |
| 9 | Sanity-check shift numbers against known published shifts; fix data issues | API polish — consistent error format, auto-generated docs | Visual polish, legends, tooltips, cross-browser check |
| 10 | Support full integration; confirm marts table matches what the API needs exactly | Full integration testing with the frontend; deploy the API publicly | Full integration testing with real backend/data; deploy to Vercel |

### Weeks 11–12 — shared, no new features

- Run the full pipeline live, start to finish, together — fix whatever breaks only when everything's connected (there's always something).
- Pick 3–5 species with the clearest, most compelling shifts to feature in the demo — don't try to show the whole dataset live.
- Finalize the README, architecture diagram, and any written deliverable the course requires.
- Rehearse the actual demo walkthrough as a team at least twice.
- Clean up code: remove dead code, consistent formatting, sensible commit history.
- This buffer is for slippage from weeks 1–10, not new scope — if everyone's on schedule, use the extra time for polish, not features.

### The one dependency worth protecting

Person C can't build anything real until Person B's API exists, and Person B can't connect real data until Person A's pipeline is live. Week 1's API contract (mocked data, real running endpoints) is what breaks that chain — it's the single most important deliverable of week 1, more than any of the "real" work, because it's what lets all three people work in parallel instead of in sequence.

## AI prompts to get each person started

The course allows AI use, so here's a starting prompt for each role. Paste the relevant one into an AI assistant to kick off that piece of the build. Each one gives the AI enough project context to be useful without you re-explaining everything from scratch.

### Person A — Data Engineering (ingestion, DuckDB, dbt)

> I'm building a class project called the Bird Range-Shift Tracker with two teammates, over about 10 weeks. The project pulls bird sighting data from the GBIF API and regional temperature data from NASA POWER, computes how each bird species' typical location has shifted between an earlier time period and a recent one, and correlates that shift with local warming trends.
>
> My part is the data engineering layer. I need to:
> 1. Write Python ingestion scripts that pull bird occurrence records from the GBIF API for a specific list of species and a specific region, and pull matching regional temperature data from NASA POWER — with proper pagination, retries, and deduplication.
> 2. Load that raw data into DuckDB.
> 3. Build dbt models (using the dbt-duckdb adapter) with a staging layer (cleaned/typed raw data), an intermediate layer (binning occurrences by time period and grid cell, adjusted for observation effort so more app usage in recent years doesn't fake a "range expansion" signal), and a marts layer that computes, per species, the centroid of its range in the earlier period vs. the recent period, the distance/direction shifted, and the correlated regional warming trend.
> 4. Set the whole thing (ingestion + dbt run + dbt test) up to run automatically on a schedule via GitHub Actions, doing a full refresh each run rather than persisting state between runs.
> 5. Only the small, final marts table needs to end up queryable by a separate FastAPI service a teammate is building — the raw and intermediate DuckDB data stays local to this pipeline.
>
> Can you help me start building this step by step? Start with the GBIF ingestion script for a single test species, and let's build up from there. Ask me about scope (which species, which region, which years) if you need it, rather than assuming.

### Person B — Backend/API (FastAPI)

> I'm building a class project called the Bird Range-Shift Tracker with two teammates, over about 10 weeks. The project computes how bird species' locations have shifted over time and correlates that with regional warming. A teammate is building a data pipeline (GBIF + NASA POWER data, processed in DuckDB and dbt) that lands a small, final results table in a hosted Postgres database — one row per species per time period, with fields like species name, time period, centroid latitude/longitude, shift distance, shift direction, and the correlated regional warming trend.
>
> My part is the API layer. I need to build a FastAPI service that:
> 1. Connects to that hosted Postgres database.
> 2. Exposes endpoints for: a list of available species, a list of regions, and the range-shift data for a given species (returning both time periods' centroids, the shift vector, and the warming trend).
> 3. Handles bad input gracefully (invalid species ID, missing data) with clear error responses.
> 4. Has a real test suite with pytest.
> 5. Is easy for a teammate on the frontend to consume — consistent JSON shape, documented via FastAPI's automatic docs.
>
> Since my teammates and I need to work in parallel, I want to start by defining the API contract with realistic mock data before real data exists, so the frontend can build against something concrete from week one. Can you help me draft that contract and scaffold the FastAPI app around it, starting with mocked responses?

### Person C — Frontend/Dashboard (Next.js + Leaflet)

> I'm building a class project called the Bird Range-Shift Tracker with two teammates, over about 10 weeks. The project shows how bird species' locations have shifted over time due to warming, and the payoff is a map that visually shows the shift.
>
> My part is the frontend. I need to build a Next.js + TypeScript app that:
> 1. Lets a user pick a bird species from a dropdown or search.
> 2. Shows a map (using Leaflet) with the species' occurrence locations, and animates or slides between an earlier time period and a recent one, so the shift is visually obvious — ideally with a time-slider control.
> 3. Displays the shift distance/direction and the correlated regional warming trend alongside the map.
> 4. Pulls its data from a FastAPI backend a teammate is building — I want to start against mocked JSON data before the real API exists, using the agreed contract, so I'm not blocked waiting on the backend.
> 5. Is deployed to Vercel by the end of the project.
>
> Can you help me scaffold this project, starting with the basic page layout and a static map with hardcoded sample data, and we'll build up the real data-fetching and animation from there?
