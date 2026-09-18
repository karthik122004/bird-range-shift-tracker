-- Effort correction. We don't have true birding-effort data (total
-- checklists / all-species observations per cell), since ingestion only
-- pulled the three target species. As a documented proxy (see
-- REPORT_NOTES.md), this uses the COMBINED occurrence count of all three
-- target species in a cell/period as a stand-in for "how much birding
-- activity happened here" -- these are all common, similarly-reported
-- backyard/feeder birds, so their combined pattern approximates where
-- observers were active, independent of any one species' actual range.
--
-- reporting_rate = a species' share of that combined local activity.
-- This is what should drive the centroid calculation in marts, NOT the
-- raw species_count, so that cells with disproportionate overall birding
-- activity (not disproportionate presence of the actual bird) don't drag
-- the computed centroid toward "where the birders are" instead of
-- "where the species is".

with binned as (
    select * from {{ ref('int_gbif_binned') }}
),

cell_totals as (
    select
        period,
        cell_lat,
        cell_lon,
        sum(species_count) as total_count_all_species
    from binned
    group by 1, 2, 3
)

select
    b.species,
    b.period,
    b.cell_lat,
    b.cell_lon,
    b.cell_center_lat,
    b.cell_center_lon,
    b.species_count,
    t.total_count_all_species,
    b.species_count::double / t.total_count_all_species as reporting_rate,
    -- MIN_CELL_OBSERVATIONS = 25: chosen by inspecting the actual
    -- distribution -- the vast majority of cells (146 of ~186 for a
    -- typical species) have 25+ combined observations, and cells below
    -- that were verified to include several with just 1-7 total
    -- observations reporting a 100% rate (all noise, not signal) that
    -- were pulling the effort-weighted centroid toward the edge of the
    -- region. A cell below this threshold is kept in the table (for
    -- transparency/debugging) but should be EXCLUDED from any
    -- reporting_rate-weighted aggregate -- see REPORT_NOTES.md.
    t.total_count_all_species >= 25 as meets_min_effort
from binned b
join cell_totals t
    on b.period = t.period
    and b.cell_lat = t.cell_lat
    and b.cell_lon = t.cell_lon
