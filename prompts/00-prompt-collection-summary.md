# Bird Range-Shift Tracker - Prompt Collection Summary

## **CRITICAL SUMMARY**: Complete Prompt Pack for Project Recreation

### **MANDATORY**: 29 Sequential Prompts

This prompt pack contains **29 detailed prompts**, one per component, designed to guide an AI coding agent through the complete recreation of the Bird Range-Shift Tracker: a dbt/DuckDB data pipeline, a hosted Postgres sync, a FastAPI backend, and a Next.js/Leaflet frontend. Each prompt follows the same four formatting techniques used throughout: **Sandwich Method**, **Attention Anchoring**, **Visual Emphasis**, and **Clear Delimiters**. Prompts 01-22 cover the original from-scratch build; **23-28 were added later**, documenting CI/testing, deployment, feature work, and the project's overall test-case generation strategy; **29 is the execution guide**, moved to the end of the numbering so it follows (and sequences) everything it synthesizes, rather than sitting in the middle of the components it describes.

**Why 29, not 23 or 01:** the guide's job is to tie together every component prompt that precedes it -- its own execution order literally reads "do 1-2, then 3, then 4-5, ..." -- so it has to come after the last thing it references, the same way it did when this pack had only 23 prompts and the guide was correctly the last one. When 24-29 were added on top of the original 23 without renumbering, the guide (then still "23") ended up sitting in the *middle* of the pack, describing prompts 24-28 that came after it -- Karthik flagged this as a real structural problem, not just a documentation gap, and it's fixed now by moving the guide to 29 and shifting everything else down to fill 23-28 in its place. A guide at the front (prompt 01) would have the opposite problem: it would have to describe prompts the reader hasn't seen yet.

### **HOW THIS PACK WAS PRODUCED**:

**CRITICAL**: This granular, file-level pack was produced by taking a higher-level, phase-by-phase prompt set (one prompt per architectural layer) and expanding each phase into per-file detail with an AI assistant -- i.e. using prompting to generate more, more detailed prompts. That is the same "prompts that generate prompts" technique demonstrated in class, applied here as an actual working step rather than a standalone example.

### **PROMPT FILES CREATED**:

1. **01-project-structure-setup.md** - Repository layout and empty scaffolding
2. **02-dependencies-and-config.md** - Python/Node dependencies, dbt and env config
3. **03-data-ingestion-scripts.md** - GBIF and NASA POWER fetch scripts
4. **04-staging-gbif-models.md** - stg_gbif_occurrences / stg_gbif_counts
5. **05-staging-nasa-power-model.md** - stg_nasa_power_temp
6. **06-intermediate-binning.md** - int_gbif_binned (period-level grid cells)
7. **07-intermediate-effort-adjustment.md** - int_gbif_effort_adjusted
8. **08-intermediate-binning-by-year.md** - int_gbif_binned_by_year
9. **09-mart-species-centroids.md** - mart_species_centroids
10. **10-mart-species-shift.md** - mart_species_shift
11. **11-mart-regional-warming.md** - mart_regional_warming
12. **12-mart-range-shift-summary.md** - mart_range_shift_summary
13. **13-mart-grid-points-by-year.md** - mart_species_grid_points_by_year
14. **14-dbt-schema-tests.md** - Generic tests across all three layers
15. **15-postgres-sync-script.md** - sync_to_postgres.py
16. **16-fastapi-main-endpoints.md** - main.py (routes, CORS, response models)
17. **17-fastapi-db-layer.md** - db.py (pg8000 data access)
18. **18-fastapi-tests.md** - test_api.py
19. **19-frontend-api-client.md** - lib/api.ts
20. **20-frontend-dashboard-page.md** - app/page.tsx
21. **21-shiftmap-base-and-animation.md** - components/ShiftMap.tsx (map + shift animation)
22. **22-shiftmap-year-slider.md** - components/ShiftMap.tsx (year slider addition)
23. **23-ci-pipeline-and-dbt-test-syntax.md** - GitHub Actions CI (API/frontend/dbt) and an accepted_values syntax fix
24. **24-ingestion-reliability-and-tests.md** - NASA POWER partial-progress fix (UC2) and ingestion pytest coverage
25. **25-deployment-prep-and-live-fixes.md** - CORS/Procfile/Python-version deployment prep and live env-var/CORS fixes
26. **26-annual-warming-trend.md** - mart_annual_temp, GET /regional-warming/by-year, and its synced Postgres table
27. **27-dashboard-layout-and-detail-components.md** - Two-column layout, SpeciesFactCard/AboutSection/SpeciesComparison/WarmingTrendChart, OG image, map projection marker
28. **28-test-case-generation-strategy.md** - Where every test case comes from (SRS use case, column contract, or a found bug) and how each layer mocks/isolates what it tests
29. **29-complete-implementation-guide.md** - Execution order and verification for the complete 01-22 + 23-27 build (last on purpose -- see above)

### **PROMPT FEATURES**:

- **Sandwich Method**: critical requirements at the start and end of each prompt
- **Attention Anchoring**: explicit MANDATORY/CRITICAL directives throughout
- **Visual Emphasis**: bold text and code blocks for concrete specifications
- **Clear Delimiters**: ### headers separating distinct sections
- **Selective Context**: each prompt scoped to one file/component only

### **ARCHITECTURE NOTE**: Separation of Concerns (MVC-Equivalent Mapping)

**CRITICAL**: This is a multi-service project, not a single desktop app, so it does not use literal Model/View/Controller class names -- the same separation of concerns is still present:

- **Model (data + business logic)**: the dbt pipeline and DuckDB -- all binning, effort-adjustment, centroid, and shift-distance calculations
- **Controller (mediation)**: the FastAPI backend -- reads only the small, final result tables and shapes responses; contains no business logic of its own
- **View (presentation)**: the Next.js/Leaflet frontend -- the map, selector, and slider; contains no calculation logic of its own

### **A NOTE ON THE SRS**:

**CRITICAL**: The project's SRS describes pushing a single small, final results table to Postgres. Prompts 01-22 push two (the range-shift summary and the year-slider's grid points); prompt 26 adds a third (the year-by-year regional temperature series) later. All three are small, derived, and read-only from the API's perspective. Worth being able to explain this as an in-spirit extension if asked, rather than treating it as silently compliant.

### CRITICAL REQUIREMENT ###
**MANDATORY**: Execute prompts 01-22 in exact numerical order -- each one depends on files created by the prompts before it. Then execute 23-28 -- 24 and 26 both assume 23's CI files already exist; 27 assumes 26's endpoint already exists; 28 assumes 14, 18, 24, and 26 all already exist, since it documents their tests rather than writing new ones. Prompt 29 is the execution guide, not a build step -- it comes last because it sequences and verifies everything before it, 01-22 and 23-27 alike. **Read 29 in full before trusting any single piece of it in isolation: it has a "known issues" section with one real, since-corrected error (the dbt test-syntax direction), and it was itself incomplete (only covering 01-22) until this update extended its execution order, verification steps, smoke test, and known issues to cover 23-27 too.**
