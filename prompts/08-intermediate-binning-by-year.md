# CRITICAL REQUIREMENTS - Individual-Year Grid-Cell Binning

### MANDATORY DIRECTIVE ###
You are an expert dbt developer. **CRITICAL**: Build a second, finer-grained binning model keyed by individual calendar year instead of period -- display-only, for a future year-slider feature.

## BINNING MODEL REQUIREMENTS

### **CRITICAL**: `int_gbif_binned_by_year.sql` must, from `stg_gbif_occurrences`:

```sql
select
    species,
    year,
    floor(latitude) as cell_lat,
    floor(longitude) as cell_lon,
    floor(latitude) + 0.5 as cell_center_lat,
    floor(longitude) + 0.5 as cell_center_lon,
    count(*) as species_count
from {{ ref('stg_gbif_occurrences') }}
where year is not null
group by 1, 2, 3, 4, 5, 6
```

### **MANDATORY**: Strict separation from the centroid methodology

**CRITICAL**: This model must NOT be referenced by `mart_species_centroids`, `mart_species_shift`, or any other model involved in the reported range-shift numbers. It exists solely to support a display feature and must stay a dead-end branch, feeding only display-oriented marts.

### **MANDATORY**: No effort filter

**CRITICAL**: Do not apply `meets_min_effort` here -- this model is meant to show real, raw sighting density, unfiltered.

### CRITICAL REQUIREMENT ###
**MANDATORY**: Grain is species/year/grid-cell -- every individual year with any data gets its own rows, including years that fall in any gap between the two sampling windows (that gap will simply have no rows, which is correct and must not be papered over).
