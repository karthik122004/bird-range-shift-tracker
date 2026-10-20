-- Regional monthly temperature grid from NASA POWER, typed and split
-- into year/month for easier joining against occurrence periods later.

select
    try_cast(lat as double) as latitude,
    try_cast(lon as double) as longitude,
    yyyymm,
    try_cast(substr(yyyymm, 1, 4) as integer) as year,
    try_cast(substr(yyyymm, 5, 2) as integer) as month,
    try_cast(t2m_c as double) as temp_c
from {{ source('raw', 'raw_nasa_power_temp') }}
