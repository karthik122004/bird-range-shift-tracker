# CRITICAL REQUIREMENTS - NASA POWER Staging Model

### MANDATORY DIRECTIVE ###
You are an expert dbt developer. **CRITICAL**: Build the staging model for raw NASA POWER regional temperature data.

## STAGING MODEL REQUIREMENTS

### **CRITICAL**: `stg_nasa_power_temp.sql` must:

- Select from the raw NASA POWER source
- Cast `year` to integer and `temp_c` to double precision
- Preserve `month` and `period` (`earlier`/`recent`) unchanged
- Apply `not_null` tests on `year` and `temp_c` -- these two fields must never be null for this model to be usable downstream

### **MANDATORY**: Independence from species data

**CRITICAL**: This model has no relationship to the GBIF staging models -- temperature data is regional and period-based only, never joined to species here.

### CRITICAL REQUIREMENT ###
**MANDATORY**: This is a pass-through, type-safety-only model, same as the GBIF staging models -- no averaging, no trend calculation. That logic belongs to `mart_regional_warming` later in this sequence.
