-- Single-row regional warming summary from the NASA POWER monthly
-- temperature grid (used in place of NOAA station data; see
-- REPORT_NOTES.md for why). Gives a period-over-period mean-temperature
-- delta plus a linear trend (regr_slope of annual mean temp on year)
-- across the full 1995-2025 span, for comparison against the species
-- range shifts in mart_species_shift.

with monthly as (
    select * from {{ ref('stg_nasa_power_temp') }}
),

annual as (
    select
        year,
        avg(temp_c) as mean_annual_temp_c
    from monthly
    group by 1
),

period_means as (
    select
        case
            when year between 1995 and 2005 then 'earlier'
            when year between 2015 and 2025 then 'recent'
        end as period,
        avg(temp_c) as mean_temp_c
    from monthly
    where year between 1995 and 2005 or year between 2015 and 2025
    group by 1
),

trend as (
    select
        regr_slope(mean_annual_temp_c, year) as warming_slope_c_per_year,
        regr_intercept(mean_annual_temp_c, year) as trend_intercept,
        corr(mean_annual_temp_c, year) as year_temp_correlation,
        count(*) as years_in_trend
    from annual
)

select
    (select mean_temp_c from period_means where period = 'earlier') as earlier_mean_temp_c,
    (select mean_temp_c from period_means where period = 'recent') as recent_mean_temp_c,
    (select mean_temp_c from period_means where period = 'recent')
        - (select mean_temp_c from period_means where period = 'earlier') as temp_delta_c,
    t.warming_slope_c_per_year,
    t.warming_slope_c_per_year * 30 as projected_warming_over_30yr_c,
    t.year_temp_correlation,
    t.years_in_trend
from trend t
