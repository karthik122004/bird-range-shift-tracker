"""
Fetch regional temperature data from the NASA POWER API.

No account or API key needed. Pairs with fetch_gbif.py's occurrence
data for the same region, so the two can be compared later.
"""

import requests


def fetch_daily_temperature(latitude: float, longitude: float,
                             start: str, end: str) -> dict:
    """
    Pull daily temperature (T2M = temp at 2 meters) for a coordinate
    and date range. Dates are YYYYMMDD strings.
    """
    resp = requests.get(
        "https://power.larc.nasa.gov/api/temporal/daily/point",
        params={
            "latitude": latitude,
            "longitude": longitude,
            "start": start,
            "end": end,
            "parameters": "T2M",
            "community": "RE",
            "format": "JSON",
        },
    )
    resp.raise_for_status()
    return resp.json()["properties"]["parameter"]["T2M"]


if __name__ == "__main__":
    # Swap in a real coordinate for the team's chosen region
    temps = fetch_daily_temperature(
        latitude=30.5, longitude=-97.7,
        start="20150101", end="20151231",
    )
    print(list(temps.items())[:5])
