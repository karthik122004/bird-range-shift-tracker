"""
Fetch bird occurrence records from GBIF for the Bird Range-Shift Tracker.

Scope (locked in for this build):
  Species : Red-bellied Woodpecker, Carolina Wren, Tufted Titmouse
  Region  : Great Lakes / Upper Midwest bounding box
            (roughly MI, WI, IL, IN, OH -- lat 38-46, lon -92 to -80)
  Periods : "earlier" 1995-2005, "recent" 2015-2025

These three species were picked because their northward range expansion
into this region is well documented in published Christmas Bird Count /
Audubon climate studies -- useful later for sanity-checking our own
numbers (see the README's Week 9 task).

Why MAX_RECORDS = 5000, not higher: GBIF's search endpoint (what this
script uses) gets slow and starts timing out on deep pagination well
before any documented hard limit -- we hit that empirically at offset
~10,800 when this was set to 20,000. GBIF's own docs point to the
asynchronous Download API for pulls beyond what the search endpoint
handles comfortably; for this project, a fixed, equal-sized cap per
species/period is both reliable AND the fairer comparison (same sample
size both periods, regardless of how different the true totals are).
The true total (before truncation) is still recorded for every
species/period in _counts.csv, since that number matters later for the
observer-effort correction even though the raw record count doesn't.

Update 2026-11-03: fetch_species_period() used to make one flat,
offset-paginated pull per period, capped at MAX_RECORDS. GBIF's search
endpoint does not return results in chronological order, so for a common
species with more than MAX_RECORDS matching records in the region/period,
that single pull could fill up entirely from whichever years GBIF happened
to list first. In practice this meant 5 of our 6 species' "earlier"
1995-2005 sample was almost entirely dated 2005, with 1995-2004 essentially
unrepresented. Fixed by splitting each period's cap evenly across every
year in it and fetching year-by-year, so no single year can crowd out the
rest (see fetch_species_period and _fetch_year below).

Output:
  data/raw/gbif/<species>_<period>.csv  -- deduped occurrence records
  data/raw/gbif/_counts.csv             -- true total vs. kept, per species/period
"""

import csv
import time
from pathlib import Path

import requests

SPECIES = [
    "Melanerpes carolinus",       # Red-bellied Woodpecker
    "Thryothorus ludovicianus",   # Carolina Wren
    "Baeolophus bicolor",         # Tufted Titmouse
    "Cardinalis cardinalis",      # Northern Cardinal
    "Poecile carolinensis",       # Carolina Chickadee
    "Coragyps atratus",           # Black Vulture
]
# Expanded from the original 3 to 6 on 2026-09-19. The three additions are
# all backed by published northward range-shift findings for this same
# eastern-US region -- see REPORT_NOTES.md "Scope decisions and rationale"
# for citations and the caveat on Black Vulture (was near-absent from this
# region in the earlier period, so its early-period centroid may be noisy;
# also partly driven by human food subsidies, not climate alone).

REGION = {
    "lat_range": "38,46",
    "lon_range": "-92,-80",
}

PERIODS = {
    "earlier": "1995,2005",
    "recent": "2015,2025",
}

PAGE_SIZE = 300           # GBIF's max per page
MAX_RECORDS = 5000        # fixed, equal cap per species/period -- see module docstring
MAX_RETRIES = 5
REQUEST_TIMEOUT = 60      # seconds; deep pages are slower than shallow ones
PAGE_DELAY = 0.5          # seconds between pages, gentler on the API
OUT_DIR = Path(__file__).resolve().parent.parent / "data" / "raw" / "gbif"  # .resolve() first: __file__ is not always absolute (e.g. bare `python3 fetch_gbif.py` from inside this folder), and parent.parent on a relative path silently stays put instead of climbing to data-pipeline/
COUNTS_PATH = OUT_DIR / "_counts.csv"


def get_taxon_key(species_name: str) -> int:
    resp = requests.get(
        "https://api.gbif.org/v1/species/match",
        params={"name": species_name},
        timeout=REQUEST_TIMEOUT,
    )
    resp.raise_for_status()
    data = resp.json()
    if data.get("matchType") == "NONE":
        raise ValueError(f"GBIF couldn't resolve species name: {species_name}")
    return data["usageKey"]


def fetch_with_retry(params: dict) -> dict:
    last_error = None
    for attempt in range(1, MAX_RETRIES + 1):
        try:
            resp = requests.get(
                "https://api.gbif.org/v1/occurrence/search",
                params=params,
                timeout=REQUEST_TIMEOUT,
            )
            resp.raise_for_status()
            return resp.json()
        except requests.RequestException as e:
            last_error = e
            if attempt == MAX_RETRIES:
                break
            wait = 2 ** attempt
            print(f"    request failed ({e}); retrying in {wait}s...")
            time.sleep(wait)
    raise last_error


def _parse_year_range(period_years: str) -> list:
    """'1995,2005' -> [1995, 1996, ..., 2005]."""
    start, end = (int(y) for y in period_years.split(","))
    return list(range(start, end + 1))


def _fetch_year(taxon_key: int, year: int, year_cap: int) -> tuple:
    """Fetch up to year_cap records for a single calendar year. Never
    raises -- a failed page just stops that year early and returns
    whatever was gathered so far, so one bad request doesn't lose an
    entire run's progress. Returns (records_dict keyed by gbifID,
    total_count GBIF reports for this single year)."""
    records = {}
    offset = 0
    total_count = None
    while offset < year_cap:
        params = {
            "taxonKey": taxon_key,
            "decimalLatitude": REGION["lat_range"],
            "decimalLongitude": REGION["lon_range"],
            "year": str(year),
            "hasCoordinate": "true",
            "hasGeospatialIssue": "false",
            "limit": PAGE_SIZE,
            "offset": offset,
        }
        try:
            data = fetch_with_retry(params)
        except requests.RequestException as e:
            print(f"      giving up on {year} after {MAX_RETRIES} attempts ({e})")
            break
        if total_count is None:
            total_count = data.get("count", 0)
        results = data["results"]
        if not results:
            break
        for r in results:
            gbif_id = r.get("gbifID") or r.get("key")
            if gbif_id in records:
                continue
            records[gbif_id] = {
                "gbifID": gbif_id,
                "species": r.get("species"),
                "decimalLatitude": r.get("decimalLatitude"),
                "decimalLongitude": r.get("decimalLongitude"),
                "eventDate": r.get("eventDate"),
                "year": r.get("year"),
                "basisOfRecord": r.get("basisOfRecord"),
                "individualCount": r.get("individualCount"),
            }
        offset += PAGE_SIZE
        if data.get("endOfRecords", True):
            break
        time.sleep(PAGE_DELAY)
    return records, (total_count or 0)


def fetch_species_period(taxon_key: int, period_years: str) -> tuple:
    """Returns (records, total_count). Fetches year-by-year within the
    period instead of one flat pull across the whole range capped at
    MAX_RECORDS -- see the "Update 2026-11-03" note in the module
    docstring for why: GBIF doesn't return results chronologically, so a
    single capped pull could be filled entirely by whichever years GBIF
    happened to list first. Splitting MAX_RECORDS evenly across every
    year in the period guarantees each year gets its own fair share
    regardless of GBIF's internal ordering or how common the species is
    in any one year."""
    years = _parse_year_range(period_years)
    per_year_cap = max(PAGE_SIZE, MAX_RECORDS // len(years))
    records = {}
    total_count = 0
    for year in years:
        year_records, year_total = _fetch_year(taxon_key, year, per_year_cap)
        total_count += year_total
        records.update(year_records)
        if year_total:
            kept = len(year_records)
            flag = " (truncated)" if year_total > kept else ""
            print(f"      {year}: kept {kept} of {year_total}{flag}")
    kept = len(records)
    if total_count > kept:
        print(f"    NOTE: truncated -- kept {kept} of {total_count} available (per-year cap of {per_year_cap})")
    return list(records.values()), total_count


def write_csv(records: list, path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    if not records:
        print(f"    no records -- skipping {path.name}")
        return
    with open(path, "w", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=records[0].keys())
        writer.writeheader()
        writer.writerows(records)
    print(f"    wrote {len(records)} rows -> {path}")


if __name__ == "__main__":
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    count_rows = []

    for species_name in SPECIES:
        print(f"\n{species_name}")
        taxon_key = get_taxon_key(species_name)
        print(f"  taxonKey: {taxon_key}")
        for period_name, years in PERIODS.items():
            print(f"  fetching {period_name} ({years})...")
            records, total_count = fetch_species_period(taxon_key, years)
            slug = species_name.lower().replace(" ", "_")
            write_csv(records, OUT_DIR / f"{slug}_{period_name}.csv")
            count_rows.append({
                "species": species_name,
                "period": period_name,
                "total_available": total_count,
                "kept": len(records),
            })
            # write counts incrementally so a later failure doesn't lose this either
            with open(COUNTS_PATH, "w", newline="") as f:
                writer = csv.DictWriter(f, fieldnames=["species", "period", "total_available", "kept"])
                writer.writeheader()
                writer.writerows(count_rows)

    print(f"\nDone. Raw files are in {OUT_DIR}")
    print(f"Per-species/period totals recorded in {COUNTS_PATH}")
