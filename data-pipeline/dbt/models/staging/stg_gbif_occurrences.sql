-- Cleans and types the raw GBIF occurrence pull. Column types are all
-- text at the raw layer on purpose (see REPORT_NOTES.md / load_to_duckdb.py):
-- GBIF's eventDate field isn't consistently formatted across records, so
-- casting happens here, deliberately, with TRY_CAST rather than letting
-- an auto-inferred CSV type break on the first inconsistent row.

with source as (
    select * from {{ source('raw', 'raw_gbif_occurrences') }}
)

select
    try_cast("gbifID" as bigint) as gbif_id,
    species,
    period,
    source_file,
    try_cast("decimalLatitude" as double) as latitude,
    try_cast("decimalLongitude" as double) as longitude,
    try_cast(year as integer) as year,
    "basisOfRecord" as basis_of_record,
    try_cast("individualCount" as integer) as individual_count,
    "eventDate" as event_date_raw,
    try_cast("eventDate" as timestamp) as event_timestamp
from source
where try_cast("decimalLatitude" as double) between -90 and 90
  and try_cast("decimalLongitude" as double) between -180 and 180
