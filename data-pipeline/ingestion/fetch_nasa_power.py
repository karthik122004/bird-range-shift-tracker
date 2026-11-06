"""
Fetch regional temperature data from the NASA POWER API for the Bird
Range-Shift Tracker.

Uses the monthly (not daily) endpoint -- plenty of resolution for a
decadal warming-trend correlation, and far lighter than pulling 30
years of daily readings. Averages a small grid of points across the
same Great Lakes / Upper Midwest region used in fetch_gbif.py, rather
than a single coordinate, so the trend isn't skewed by one spot.

No account or API key needed.

Output: data/raw/nasa_power/regional_monthly_temp.csv
"""

import csv
import time
from pathlib import Path

import requests

# Same region as fetch_gbif.py (lat 38-46, lon -92 to -80) -- a light
# grid of points spread across it, not just the center.
GRID_POINTS = [
    (40, -90), (40, -82),
    (44, -90), (44, -82),
    (42, -86),
]

START_YEAR = 1995
END_YEAR = 2025
MAX_RETRIES = 4
OUT_PATH = Path(__file__).parent.parent / "data" / "raw" / "nasa_power" / "regional_monthly_temp.csv"


def fetch_monthly_temp(lat: float, lon: float) -> dict:
    for attempt in range(1, MAX_RETRIES + 1):
        try:
            resp = requests.get(
                "https://power.larc.nasa.gov/api/temporal/monthly/point",
                params={
                    "latitude": lat,
                    "longitude": lon,
                    "start": START_YEAR,
                    "end": END_YEAR,
                    "parameters": "T2M",
                    "community": "RE",
                    "format": "JSON",
                },
                timeout=30,
            )
            resp.raise_for_status()
            return resp.json()["properties"]["parameter"]["T2M"]
        except requests.RequestException as e:
            if attempt == MAX_RETRIES:
                raise
            wait = 2 ** attempt
            print(f"  request failed ({e}); retrying in {wait}s...")
            time.sleep(wait)


def run(grid_points=GRID_POINTS, out_path=OUT_PATH):
    """Fetch every grid point and write the combined CSV. Pulled out of
    __main__ so tests can call it directly with a fake grid/out_path
    instead of touching the real data file or the network (see
    tests/test_fetch_nasa_power.py).

    Each grid point is written to disk as soon as it's fetched (not
    batched up and written once at the end) and a point that exhausts its
    retries is skipped -- logged, not raised -- rather than allowed to
    crash the whole run. Same "don't lose progress already collected"
    guarantee fetch_gbif.py gives per-year, applied here per grid point
    (see Use Case 2 in the SRS, which names NASA POWER alongside GBIF).
    Returns the rows written, mainly so tests can assert on them.
    """
    out_path = Path(out_path)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    rows = []
    with open(out_path, "w", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=["lat", "lon", "yyyymm", "t2m_c"])
        writer.writeheader()
        for lat, lon in grid_points:
            print(f"fetching ({lat}, {lon})...")
            try:
                temps = fetch_monthly_temp(lat, lon)
            except requests.RequestException as e:
                print(f"  giving up on ({lat}, {lon}) after {MAX_RETRIES} attempts ({e}); keeping points already collected")
                continue
            point_rows = [
                {"lat": lat, "lon": lon, "yyyymm": yyyymm, "t2m_c": value}
                for yyyymm, value in temps.items()
                if not yyyymm.endswith("13")  # NASA POWER's annual-average row
            ]
            writer.writerows(point_rows)
            f.flush()
            rows.extend(point_rows)
            time.sleep(0.2)

    print(f"\nWrote {len(rows)} rows -> {out_path}")
    return rows


if __name__ == "__main__":
    run()
