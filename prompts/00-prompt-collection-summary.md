# Bird Range-Shift Tracker - Prompt Collection Summary

## **CRITICAL SUMMARY**: Complete Prompt Pack for Project Recreation

### **MANDATORY**: 23 Sequential Prompts

This prompt pack contains **23 detailed prompts**, one per component, designed to guide an AI coding agent through the complete recreation of the Bird Range-Shift Tracker: a dbt/DuckDB data pipeline, a hosted Postgres sync, a FastAPI backend, and a Next.js/Leaflet frontend. Each prompt follows the same four formatting techniques used throughout: **Sandwich Method**, **Attention Anchoring**, **Visual Emphasis**, and **Clear Delimiters**.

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
23. **23-complete-implementation-guide.md** - Execution order and verification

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

**CRITICAL**: The project's SRS describes pushing a single small, final results table to Postgres. This pack pushes two (the range-shift summary and the year-slider's grid points) -- both small, both derived, both read-only from the API's perspective. Worth being able to explain this as an in-spirit extension if asked, rather than treating it as silently compliant.

### CRITICAL REQUIREMENT ###
**MANDATORY**: Execute these prompts in exact numerical order -- each one depends on files created by the prompts before it.
