# CRITICAL REQUIREMENTS - Species Shift Distance Mart

### MANDATORY DIRECTIVE ###
You are an expert dbt developer. **CRITICAL**: Build the mart that turns each species' earlier and recent centroids into a single shift distance, bearing, and compass direction.

## SHIFT MODEL REQUIREMENTS

### **CRITICAL**: `mart_species_shift.sql` must, from `mart_species_centroids`:

- Self-join the earlier-period row to the recent-period row for each species
- Compute great-circle distance in kilometers between the two centroids, for both the naive and weighted methods: `naive_shift_km`, `weighted_shift_km`
- Compute the bearing in degrees for both methods: `naive_bearing_degrees`, `weighted_bearing_degrees`
- Translate each bearing into a compass-direction label (N, NE, E, SE, S, SW, W, NW): `naive_shift_direction`, `weighted_shift_direction`

### **MANDATORY**: Tests

**CRITICAL**: `species` must be both `not_null` and `unique` -- exactly one shift row per species. `naive_shift_km` and `weighted_shift_km` must be `not_null`.

### CRITICAL REQUIREMENT ###
**MANDATORY**: Use the haversine formula (or equivalent great-circle method) for distance -- a flat-earth approximation introduces meaningful error at the scale of hundreds of kilometers and must not be used.
