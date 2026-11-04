# CRITICAL REQUIREMENTS - dbt Schema Tests

### MANDATORY DIRECTIVE ###
You are an expert dbt developer. **CRITICAL**: Write generic tests (schema.yml) across the staging, intermediate, and marts layers so a broken model fails loudly instead of silently producing bad numbers.

## TEST REQUIREMENTS

### **CRITICAL**: Staging layer

- `stg_gbif_occurrences`: `species` not_null; `period` not_null + `accepted_values(['earlier', 'recent'])`; `gbif_id` unique where present
- `stg_nasa_power_temp`: `year` not_null, `temp_c` not_null

### **MANDATORY**: Intermediate layer

**CRITICAL**: `int_gbif_binned`: `species` not_null, `period` not_null + `accepted_values`, `species_count` not_null. `int_gbif_binned_by_year`: `species`, `year`, `species_count` all not_null. `int_gbif_effort_adjusted`: `species`, `period`, `reporting_rate` all not_null.

### **MANDATORY**: Marts layer

**CRITICAL**: `mart_species_centroids`: `species` not_null, `period` not_null + `accepted_values`, both centroid lat/lon not_null. `mart_species_shift`: `species` not_null + unique. `mart_range_shift_summary`: `species` not_null + unique. `mart_species_grid_points_by_year`: `species`, `year`, `lat`, `lon`, `species_count` all not_null.

### **MANDATORY**: Exact `accepted_values` syntax

**CRITICAL**: Write every `accepted_values` test as:

```yaml
- accepted_values:
    values: ['earlier', 'recent']
```

**never** with a nested `arguments:` key -- that form is invalid dbt YAML and raises "macro 'dbt_macro__test_accepted_values' takes no keyword argument 'arguments'" at compile time, breaking `dbt run` for the entire project, not just the one model.

### CRITICAL REQUIREMENT ###
**MANDATORY**: Run `dbt test` after every single schema.yml change, not just after model changes -- a YAML syntax mistake here breaks the whole project's compilation, not just one test.
