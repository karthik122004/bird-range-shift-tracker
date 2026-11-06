"""
Tests for fetch_nasa_power.py's Use Case 2 behavior (SRS): a data-source
request that exhausts its retries must not discard data already
collected earlier in the same run. Precondition in the SRS names "the
GBIF or NASA POWER API is slow, rate-limiting, or times out" explicitly,
so this covers NASA POWER the same way test_fetch_gbif.py covers GBIF.

Network is mocked throughout -- no live calls to the NASA POWER API, and
no writes to the real data/raw/nasa_power/ file (out_path is always a
tmp_path fixture).
"""
from unittest.mock import patch

import requests

from ingestion.fetch_nasa_power import run


def _fake_response(t2m):
    class FakeResp:
        def raise_for_status(self):
            pass

        def json(self):
            return {"properties": {"parameter": {"T2M": t2m}}}

    return FakeResp()


def test_run_keeps_other_points_when_one_exhausts_retries(tmp_path):
    fail_point = (44, -90)
    good_points = [(40, -90), (40, -82), (44, -82)]
    grid_points = [fail_point] + good_points

    def fake_get(url, params=None, timeout=None):
        lat, lon = params["latitude"], params["longitude"]
        if (lat, lon) == fail_point:
            raise requests.exceptions.ConnectionError("simulated failure")
        # 199513 is NASA POWER's annual-average row and should be dropped
        return _fake_response({"199501": 1.0, "199502": 2.0, "199513": 99.0})

    out_path = tmp_path / "regional_monthly_temp.csv"
    with patch("time.sleep", lambda s: None), patch("requests.get", side_effect=fake_get):
        rows = run(grid_points=grid_points, out_path=out_path)

    assert {(r["lat"], r["lon"]) for r in rows} == set(good_points)
    assert len(rows) == len(good_points) * 2  # 2 valid months each
    assert out_path.exists()
    assert len(out_path.read_text().strip().splitlines()) == 1 + len(rows)  # header + rows


def test_run_does_not_crash_when_every_point_fails(tmp_path):
    def fake_get(url, params=None, timeout=None):
        raise requests.exceptions.Timeout("simulated timeout")

    out_path = tmp_path / "regional_monthly_temp.csv"
    with patch("time.sleep", lambda s: None), patch("requests.get", side_effect=fake_get):
        rows = run(grid_points=[(40, -90), (40, -82)], out_path=out_path)

    assert rows == []
    assert out_path.exists()  # header still written; run() returned instead of raising
