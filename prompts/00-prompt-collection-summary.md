# Bird Range-Shift Tracker - Prompt Collection Summary

## **CRITICAL SUMMARY**: Complete Prompt Pack for Project Recreation

### **MANDATORY**: 29 Sequential Prompts

This prompt pack contains **29 detailed prompts**, one per component, designed to guide an AI coding agent through the complete recreation of the Bird Range-Shift Tracker: a dbt/DuckDB data pipeline, a hosted Postgres sync, a FastAPI backend, and a Next.js/Leaflet frontend. Each prompt follows the same four formatting techniques used throughout: **Sandwich Method**, **Attention Anchoring**, **Visual Emphasis**, and **Clear Delimiters**. Prompts 01-23 cover the original from-scratch build; **24-29 were added later**, documenting CI/testing, deployment, feature work, and the project's overall test-case generation strategy -- same numbering, same formatting conventions. **Prompt 23's own "known issues" section had a real error** (it told a rebuilder to undo the exact dbt test-syntax fix prompt 24 documents) -- fixed in place rather than left stale, since an AI agent or a person following it literally would reintroduce a cleared deprecation warning.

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
23. **23-complete-implementation-guide.md** - Execution order and verification for the complete 01-22 + 24-28 build
24. **24-ci-pipeline-and-dbt-test-syntax.md** - GitHub Actions CI (API/frontend/dbt) and an accepted_values syntax fix
25. **25-ingestion-reliability-and-tests.md** - NASA POWER partial-progress fix (UC2) and ingestion pytest coverage
26. **26-deployment-prep-and-live-fixes.md** - CORS/Procfile/Python-version deployment prep and live env-var/CORS fixes
27. **27-annual-warming-trend.md** - mart_annual_temp, GET /regional-warming/by-year, and its synced Postgres table
28. **28-dashboard-layout-and-detail-components.md** - Two-column layout, SpeciesFactCard/AboutSection/SpeciesComparison/WarmingTrendChart, OG image, map projection marker
29. **29-test-case-generation-strategy.md** - Where every test case comes from (SRS use case, column contract, or a found bug) and how each layer mocks/isolates what it tests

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

**CRITICAL**: The project's SRS describes pushing a single small, final results table to Postgres. Prompts 01-23 push two (the range-shift summary and the year-slider's grid points); prompt 27 adds a third (the year-by-year regional temperature series) later. All three are small, derived, and read-only from the API's perspective. Worth being able to explain this as an in-spirit extension if asked, rather than treating it as silently compliant.

### CRITICAL REQUIREMENT ###
**MANDATORY**: Execute prompts 01-22 in exact numerical order -- each one depends on files created by the prompts before it. Prompt 23 is the execution guide, not a build step; it now also sequences 24-28 (previously it only covered 01-22, which was itself an incompleteness Karthik flagged -- see below). 25 and 27 both assume 24's CI files already exist; 28 assumes 27's endpoint already exists; 29 assumes 14, 18, 25, and 27 all already exist, since it documents their tests rather than writing new ones. **Read 23 in full before trusting any single piece of it in isolation -- its "known issues" section had a real, since-corrected error (item 1), and it was incomplete in only covering 01-22 until this update extended its execution order, verification steps, smoke test, and known issues to cover 24-28 too.**
