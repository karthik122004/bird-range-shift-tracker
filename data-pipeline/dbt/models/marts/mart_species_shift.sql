-- Range-shift distance and direction per species between the "earlier"
-- (1995-2005) and "recent" (2015-2025) periods, computed for both the
-- naive and effort-weighted centroids from mart_species_centroids.
--
-- Distance uses the haversine formula (great-circle distance, km).
-- Bearing is the initial compass bearing from the earlier centroid to
-- the recent one, 0-360 degrees, bucketed into 8-point compass text
-- for readability.

with centroids as (
    select * from {{ ref('mart_species_centroids') }}
),

earlier as (
    select
        species,
        naive_centroid_lat as naive_lat_earlier,
        naive_centroid_lon as naive_lon_earlier,
        naive_total_occurrences as naive_occurrences_earlier,
        weighted_centroid_lat as weighted_lat_earlier,
        weighted_centroid_lon as weighted_lon_earlier,
        weighted_cells_used as weighted_cells_earlier
    from centroids
    where period = 'earlier'
),

recent as (
    select
        species,
        naive_centroid_lat as naive_lat_recent,
        naive_centroid_lon as naive_lon_recent,
        naive_total_occurrences as naive_occurrences_recent,
        weighted_centroid_lat as weighted_lat_recent,
        weighted_centroid_lon as weighted_lon_recent,
        weighted_cells_used as weighted_cells_recent
    from centroids
    where period = 'recent'
),

joined as (
    select
        e.species,
        e.naive_lat_earlier, e.naive_lon_earlier, r.naive_lat_recent, r.naive_lon_recent,
        e.naive_occurrences_earlier, r.naive_occurrences_recent,
        e.weighted_lat_earlier, e.weighted_lon_earlier, r.weighted_lat_recent, r.weighted_lon_recent,
        e.weighted_cells_earlier, r.weighted_cells_recent
    from earlier e
    join recent r on e.species = r.species
),

distances as (
    select
        *,
        2 * 6371 * asin(sqrt(
            pow(sin(radians(naive_lat_recent - naive_lat_earlier) / 2), 2) +
            cos(radians(naive_lat_earlier)) * cos(radians(naive_lat_recent)) *
            pow(sin(radians(naive_lon_recent - naive_lon_earlier) / 2), 2)
        )) as naive_shift_km,

        (degrees(atan2(
            sin(radians(naive_lon_recent - naive_lon_earlier)) * cos(radians(naive_lat_recent)),
            cos(radians(naive_lat_earlier)) * sin(radians(naive_lat_recent)) -
            sin(radians(naive_lat_earlier)) * cos(radians(naive_lat_recent)) * cos(radians(naive_lon_recent - naive_lon_earlier))
        )) + 360) % 360 as naive_bearing_degrees,

        2 * 6371 * asin(sqrt(
            pow(sin(radians(weighted_lat_recent - weighted_lat_earlier) / 2), 2) +
            cos(radians(weighted_lat_earlier)) * cos(radians(weighted_lat_recent)) *
            pow(sin(radians(weighted_lon_recent - weighted_lon_earlier) / 2), 2)
        )) as weighted_shift_km,

        (degrees(atan2(
            sin(radians(weighted_lon_recent - weighted_lon_earlier)) * cos(radians(weighted_lat_recent)),
            cos(radians(weighted_lat_earlier)) * sin(radians(weighted_lat_recent)) -
            sin(radians(weighted_lat_earlier)) * cos(radians(weighted_lat_recent)) * cos(radians(weighted_lon_recent - weighted_lon_earlier))
        )) + 360) % 360 as weighted_bearing_degrees
    from joined
)

select
    species,
    naive_lat_earlier, naive_lon_earlier, naive_lat_recent, naive_lon_recent,
    naive_occurrences_earlier, naive_occurrences_recent,
    naive_shift_km,
    naive_bearing_degrees,
    case
        when naive_bearing_degrees between 22.5 and 67.5 then 'NE'
        when naive_bearing_degrees between 67.5 and 112.5 then 'E'
        when naive_bearing_degrees between 112.5 and 157.5 then 'SE'
        when naive_bearing_degrees between 157.5 and 202.5 then 'S'
        when naive_bearing_degrees between 202.5 and 247.5 then 'SW'
        when naive_bearing_degrees between 247.5 and 292.5 then 'W'
        when naive_bearing_degrees between 292.5 and 337.5 then 'NW'
        else 'N'
    end as naive_shift_direction,

    weighted_lat_earlier, weighted_lon_earlier, weighted_lat_recent, weighted_lon_recent,
    weighted_cells_earlier, weighted_cells_recent,
    weighted_shift_km,
    weighted_bearing_degrees,
    case
        when weighted_bearing_degrees between 22.5 and 67.5 then 'NE'
        when weighted_bearing_degrees between 67.5 and 112.5 then 'E'
        when weighted_bearing_degrees between 112.5 and 157.5 then 'SE'
        when weighted_bearing_degrees between 157.5 and 202.5 then 'S'
        when weighted_bearing_degrees between 202.5 and 247.5 then 'SW'
        when weighted_bearing_degrees between 247.5 and 292.5 then 'W'
        when weighted_bearing_degrees between 292.5 and 337.5 then 'NW'
        else 'N'
    end as weighted_shift_direction
from distances
