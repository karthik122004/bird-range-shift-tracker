# CRITICAL REQUIREMENTS - Period-Level Grid-Cell Binning

### MANDATORY DIRECTIVE ###
You are an expert dbt developer. **CRITICAL**: Build the intermediate model that bins raw occurrences into fixed grid cells per species and period -- the foundation for the centroid calculation.

## BINNING MODEL REQUIREMENTS

### **CRITICAL**: `int_gbif_binned.sql` must, from `stg_gbif_occurrences`:

- Bin every occurrence into a 1-degree grid cell: `floor(latitude) as cell_lat`, `floor(longitude) as cell_lon`
- Compute a cell-center point at `+0.5` offset from each: `cell_center_lat`, `cell_center_lon`
- Count occurrences per species/period/cell as `species_count`
- Group by species, period, and all four lat/lon columns

### **MANDATORY**: Grain

**CRITICAL**: The output grain is exactly one row per species/period/grid-cell -- never collapse period, never collapse species.

### CRITICAL REQUIREMENT ###
**MANDATORY**: This model feeds the actual centroid/shift methodology used in the project's reported results -- any change here changes the science, not just the display. Treat it as the most sensitive model in the pipeline.
