-- Final report-ready table: one row per species, combining its
-- observed range shift (naive and effort-adjusted) with the regional
-- warming context over the same 1995-2025 span. This is the core
-- output of the data pipeline -- everything upstream (raw ingestion,
-- staging, grid binning, effort correction) exists to produce this.

select
    s.*,
    w.earlier_mean_temp_c,
    w.recent_mean_temp_c,
    w.temp_delta_c,
    w.warming_slope_c_per_year,
    w.projected_warming_over_30yr_c,
    w.year_temp_correlation
from {{ ref('mart_species_shift') }} s
cross join {{ ref('mart_regional_warming') }} w
