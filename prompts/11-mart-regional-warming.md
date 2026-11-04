# CRITICAL REQUIREMENTS - Regional Warming Mart

### MANDATORY DIRECTIVE ###
You are an expert dbt developer. **CRITICAL**: Build the single-row mart summarizing regional temperature change, independent of any individual species.

## WARMING MODEL REQUIREMENTS

### **CRITICAL**: `mart_regional_warming.sql` must, from `stg_nasa_power_temp`, produce exactly one row with:

- `earlier_mean_temp_c`, `recent_mean_temp_c` -- mean temperature for each sampling window
- `temp_delta_c` -- the simple difference between the two means
- `warming_slope_c_per_year` -- a linear regression trend across all available years
- `projected_warming_over_30yr_c` -- the slope projected forward 30 years
- `year_temp_correlation` -- correlation coefficient between year and temperature, as a rough indicator of how linear the trend actually is

### **MANDATORY**: Single-row output

**CRITICAL**: This model must return exactly one row, with no species or grid-cell dimension -- it is regional context, joined to every species equally in the final report.

### CRITICAL REQUIREMENT ###
**MANDATORY**: Do not let this model silently drop to zero rows if the staging data is incomplete -- a missing or empty warming row should be an obvious, loud failure (a dbt test catching zero rows), not a null that quietly propagates into the final report.
