-- Same 1-degree grid-cell binning as int_gbif_binned, but by individual
-- calendar year instead of by period (earlier/recent). Exists only to
-- support the dashboard's year slider, which needs finer time resolution
-- than the two-period split used everywhere else in this pipeline (the
-- actual centroid/shift methodology stays period-based -- see
-- int_gbif_binned / int_gbif_effort_adjusted -- this model doesn't feed
-- into that math at all, it's a separate, display-only view of the same
-- raw occurrences).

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
