# CRITICAL REQUIREMENTS - Effort-Adjusted Reporting Rate

### MANDATORY DIRECTIVE ###
You are an expert dbt developer. **CRITICAL**: Build the model that corrects raw sighting counts for uneven observer effort across cells.

## EFFORT ADJUSTMENT REQUIREMENTS

### **CRITICAL**: `int_gbif_effort_adjusted.sql` must:

- Use combined activity across all six species in a cell as an effort proxy -- cells with more total birdwatching activity are assumed to have more reliable counts
- Compute a `reporting_rate` per species/period/cell: that species' share of the cell's combined activity
- Add a `meets_min_effort` boolean flag marking cells with enough combined activity to trust for the weighted centroid

### **MANDATORY**: Purpose boundary

**CRITICAL**: `meets_min_effort` exists to protect the **weighted centroid calculation** from noise in low-activity cells. It must never be applied anywhere that needs to show real, unfiltered sighting counts -- suppressing low-count cells there would hide genuine data, a different and worse problem than noise in a centroid average.

### CRITICAL REQUIREMENT ###
**MANDATORY**: Document in this model's description exactly which downstream model is allowed to apply `meets_min_effort` (the weighted centroid in `mart_species_centroids`) and state explicitly that display-only models must not use it.
