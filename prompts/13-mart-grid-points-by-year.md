# CRITICAL REQUIREMENTS - Year-Slider Grid Points Mart

### MANDATORY DIRECTIVE ###
You are an expert dbt developer. **CRITICAL**: Build the small, display-only mart that feeds the dashboard's year slider -- real sighting-density grid cells, by individual year.

## MODEL REQUIREMENTS

### **CRITICAL**: `mart_species_grid_points_by_year.sql` must:

```sql
select
    species,
    year,
    cell_center_lat as lat,
    cell_center_lon as lon,
    species_count
from {{ ref('int_gbif_binned_by_year') }}
```

### **MANDATORY**: Tests

**CRITICAL**: `species`, `year`, `lat`, `lon`, and `species_count` must all be `not_null`. No `accepted_values` test on `year` -- unlike `period`, it is not a fixed small enum.

### **MANDATORY**: Independence

**CRITICAL**: This mart must have zero relationship to `mart_species_centroids` or `mart_species_shift` -- it is a separate, parallel data path that exists only to support the year-slider UI feature.

### CRITICAL REQUIREMENT ###
**MANDATORY**: This is the second table that leaves DuckDB for Postgres, alongside `mart_range_shift_summary` -- keep it small and derived, consistent with the SRS's intent even though it is a second table rather than the single one originally described.
