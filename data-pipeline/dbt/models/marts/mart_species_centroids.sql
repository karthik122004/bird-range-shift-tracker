-- Per species/period range centroid, computed two ways:
--   naive:            occurrence-count-weighted mean of grid-cell centers,
--                      using every cell (subject to the raw citizen-science
--                      effort bias described in REPORT_NOTES.md).
--   effort-weighted:  reporting-rate-weighted mean, restricted to cells
--                      that clear the minimum-sample-size floor
--                      (meets_min_effort, >= 25 total multi-species
--                      observations in that cell/period). This is our
--                      attempt to correct for the ~30-42x growth in
--                      observer effort between the "earlier" and "recent"
--                      periods rather than mistaking more birders for
--                      more birds.

with adjusted as (
    select * from {{ ref('int_gbif_effort_adjusted') }}
),

naive as (
    select
        species,
        period,
        sum(cell_center_lat * species_count) / sum(species_count) as naive_centroid_lat,
        sum(cell_center_lon * species_count) / sum(species_count) as naive_centroid_lon,
        sum(species_count) as naive_total_occurrences,
        count(*) as naive_cells_used
    from adjusted
    group by 1, 2
),

effort_weighted as (
    select
        species,
        period,
        sum(cell_center_lat * reporting_rate) / sum(reporting_rate) as weighted_centroid_lat,
        sum(cell_center_lon * reporting_rate) / sum(reporting_rate) as weighted_centroid_lon,
        sum(reporting_rate) as weighted_total_reporting_rate,
        count(*) as weighted_cells_used
    from adjusted
    where meets_min_effort
    group by 1, 2
)

select
    n.species,
    n.period,
    n.naive_centroid_lat,
    n.naive_centroid_lon,
    n.naive_total_occurrences,
    n.naive_cells_used,
    w.weighted_centroid_lat,
    w.weighted_centroid_lon,
    w.weighted_total_reporting_rate,
    w.weighted_cells_used
from naive n
left join effort_weighted w
    on n.species = w.species and n.period = w.period
