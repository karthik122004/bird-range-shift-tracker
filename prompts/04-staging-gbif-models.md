# CRITICAL REQUIREMENTS - GBIF Staging Models

### MANDATORY DIRECTIVE ###
You are an expert dbt developer. **CRITICAL**: Build the staging layer for raw GBIF data -- type-safety and column renaming only, zero business logic.

## STAGING MODEL REQUIREMENTS

### **CRITICAL**: `stg_gbif_occurrences.sql` must:

- Select from the raw GBIF source
- Cast `latitude`/`longitude` to double precision
- Preserve the `period` field (`earlier`/`recent`) as-is
- Cast year with `try_cast(year as integer) as year` -- using `try_cast` specifically, so a malformed year becomes null rather than failing the whole build
- Preserve `species` (scientific name) and a stable `gbif_id` unchanged

### **MANDATORY**: `stg_gbif_counts.sql` must:

**CRITICAL**: Provide a lightweight per-species/period occurrence count, used later as part of the effort-adjustment denominator -- still no filtering or weighting logic at this layer.

### **MANDATORY**: No filtering

**CRITICAL**: Neither model may drop or filter rows. Every raw record that was fetched must still be present after staging -- filtering and weighting belong exclusively to the intermediate layer.

### CRITICAL REQUIREMENT ###
**MANDATORY**: Both the `period` field and the individual `year` field must survive staging, even though only `period` is used by the centroid math today -- `year` is needed by a later feature (the year slider) and must not be dropped here.
