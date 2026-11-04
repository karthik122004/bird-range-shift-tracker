-- Per species/year/grid-cell sighting density, for the dashboard's year
-- slider (replaces an earlier period-level-only version of this mart --
-- this is a strict refinement of the same idea, so there's no reason to
-- keep both).

select
    species,
    year,
    cell_center_lat as lat,
    cell_center_lon as lon,
    species_count
from {{ ref('int_gbif_binned_by_year') }}
