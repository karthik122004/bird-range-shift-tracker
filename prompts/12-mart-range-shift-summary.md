# CRITICAL REQUIREMENTS - Final Range-Shift Summary Mart

### MANDATORY DIRECTIVE ###
You are an expert dbt developer. **CRITICAL**: Build the final, small, report-ready table that joins each species' shift data with the regional warming context -- the core deliverable of the entire pipeline.

## SUMMARY MODEL REQUIREMENTS

### **CRITICAL**: `mart_range_shift_summary.sql` must:

- Join `mart_species_shift` (one row per species) against `mart_regional_warming` (one row, cross-joined to every species)
- Produce exactly one row per species, with every shift column plus every warming column present
- Be the ONLY table whose columns matter to the API -- nothing downstream of this model should need to know about grid cells, effort adjustment, or raw occurrences

### **MANDATORY**: Tests

**CRITICAL**: `species` must be both `not_null` and `unique`.

### **MANDATORY**: Per the SRS

**CRITICAL**: This is the "small, final results table" the SRS's Design Constraints describe as the only thing allowed to leave DuckDB for the hosted database. Be able to justify any additional table added later (such as the year-slider's grid points) as a small, derived, marts-layer table in the same spirit, not raw or intermediate data.

### CRITICAL REQUIREMENT ###
**MANDATORY**: This table must be small -- one row per species, a few dozen columns, nothing resembling raw occurrence-level data. If it starts looking large, something upstream has leaked grain it shouldn't have.
