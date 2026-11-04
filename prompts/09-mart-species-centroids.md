# CRITICAL REQUIREMENTS - Species Centroid Marts

### MANDATORY DIRECTIVE ###
You are an expert dbt developer. **CRITICAL**: Build the mart that computes both a naive and an effort-adjusted geographic centroid per species per period -- the core scientific output of the pipeline.

## CENTROID MODEL REQUIREMENTS

### **CRITICAL**: `mart_species_centroids.sql` must produce one row per species/period with:

- `naive_centroid_lat`, `naive_centroid_lon` -- a simple count-weighted average position, computed from `int_gbif_binned` (every cell counted equally by its raw `species_count`)
- `weighted_centroid_lat`, `weighted_centroid_lon` -- an effort-adjusted average position, computed from `int_gbif_effort_adjusted`, filtered to cells where `meets_min_effort` is true
- `naive_occurrence_count` / `weighted_cell_count` -- the number of raw occurrences / qualifying cells behind each centroid, for transparency

### **MANDATORY**: Tests

**CRITICAL**: `species` and `naive_centroid_lat`/`naive_centroid_lon` must be `not_null`. `period` must be `not_null` and `accepted_values` constrained to exactly `['earlier', 'recent']` -- written as `accepted_values: {values: [...]}` directly under the test name, never with an `arguments:` key nested under it (that nested form is invalid dbt YAML and will fail with "takes no keyword argument 'arguments'").

### CRITICAL REQUIREMENT ###
**MANDATORY**: Both centroid methods must be computed and kept, side by side, for every species/period -- never replace the naive method with the weighted one. The dashboard and the report both show both, so a user can see how much effort-adjustment changes the answer.
