-- Bins individual occurrence records into 1-degree grid cells per
-- species/period. A 1-degree cell (~85-110km on a side in this region)
-- keeps most cells populated given ~5,100 records spread over an
-- 8x12-degree bounding box -- fine enough to see spatial structure,
-- coarse enough not to be mostly-empty noise.

select
    species,
    period,
    floor(latitude) as cell_lat,
    floor(longitude) as cell_lon,
    floor(latitude) + 0.5 as cell_center_lat,
    floor(longitude) + 0.5 as cell_center_lon,
    count(*) as species_count
from {{ ref('stg_gbif_occurrences') }}
group by 1, 2, 3, 4, 5, 6
