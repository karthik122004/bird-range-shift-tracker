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


if __name__ == "__main__":
    rows = []
    for lat, lon in GRID_POINTS:
        print(f"fetching ({lat}, {lon})...")
        temps = fetch_monthly_temp(lat, lon)
        for yyyymm, value in temps.items():
            if yyyymm.endswith("13"):  # NASA POWER's annual-average row
                continue
            rows.append({"lat": lat, "lon": lon, "yyyymm": yyyymm, "t2m_c": value})
        time.sleep(0.2)

    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    with open(OUT_PATH, "w", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=["lat", "lon", "yyyymm", "t2m_c"])
        writer.writeheader()
        writer.writerows(rows)
    print(f"\nWrote {len(rows)} rows -> {OUT_PATH}")
