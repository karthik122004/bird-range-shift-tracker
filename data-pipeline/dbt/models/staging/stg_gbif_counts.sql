-- True GBIF total vs. kept, per species/period. See REPORT_NOTES.md --
-- the ratio between periods here is the direct evidence for the
-- observer-effort correction applied in the intermediate layer.

select
    species,
    period,
    try_cast(total_available as integer) as total_available,
    try_cast(kept as integer) as kept
from {{ source('raw', 'raw_gbif_counts') }}
