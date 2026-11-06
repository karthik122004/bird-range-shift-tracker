-- Year-by-year regional mean temperature, with a fitted trend-line value
-- per year -- the row-level companion to mart_regional_warming.sql's
-- single-row summary. Exists so the frontend can chart the actual warming
-- trend (point-by-point, with a fitted line) instead of only showing the
-- two-period summary numbers. Recomputes the same regr_slope/regr_intercept
-- trend mart_regional_warming.sql does (DuckDB has no cross-model CTE
-- reuse), so the fitted line here and the slope/correlation shown
-- elsewhere always agree -- if you change the trend calculation, change
-- it in both places.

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

trend as (
    select
        regr_slope(mean_annual_temp_c, year) as slope,
        regr_intercept(mean_annual_temp_c, year) as intercept
    from annual
)

select
    a.year,
    a.mean_annual_temp_c,
    t.slope * a.year + t.intercept as fitted_temp_c,
    case
        when a.year between 1995 and 2005 then 'earlier'
        when a.year between 2015 and 2025 then 'recent'
        else 'gap'
    end as period
from annual a
cross join trend t
order by a.year
