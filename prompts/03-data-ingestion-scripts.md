# CRITICAL REQUIREMENTS - Data Ingestion Scripts

### MANDATORY DIRECTIVE ###
You are an expert data engineer. **CRITICAL**: Write the two scripts that pull raw source data into local files for dbt to stage -- GBIF occurrences and NASA POWER temperature.

## GBIF FETCH REQUIREMENTS

### **CRITICAL**: `fetch_gbif.py` must:

- Define a fixed `SPECIES` list of exactly six scientific names: `Melanerpes carolinus`, `Thryothorus ludovicianus`, `Baeolophus bicolor`, `Cardinalis cardinalis`, `Poecile carolinensis`, `Coragyps atratus`
- Query the GBIF occurrence search API per species, for two fixed sampling windows: an **earlier** period (1995-2005) and a **recent** period (2015-2025), over a fixed regional bounding box
- Paginate through all matching results per species/period
- Write raw records (species, period, latitude, longitude, year, a stable `gbif_id`) to a local raw-data location that the dbt staging layer sources from

### **MANDATORY**: NASA POWER fetch requirements

**CRITICAL**: Pull monthly regional temperature data for the same two sampling windows, over the same fixed region, and write raw (year, month, temp_c, period) records locally for staging.

### **MANDATORY**: No hosted writes

**CRITICAL**: Neither script touches Postgres or any network database -- both write to local files only, consistent with the pipeline's local-first design.

### CRITICAL REQUIREMENT ###
**MANDATORY**: Keep the `SPECIES` list in exactly one place in this script -- every other file that needs species names (the sync script's slug mapping, tests) must be checked against this list, not redefine it independently.
