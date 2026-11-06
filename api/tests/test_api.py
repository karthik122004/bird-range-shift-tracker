"""
Tests for the Results API, per the SRS's Reliability/Robustness NFRs and
Use Cases 5/6.

The database layer is mocked throughout, so these tests check routing,
response shaping, and error handling without needing a live connection to
Neon. To check the real, end-to-end path against the actual hosted
database, run the server (uvicorn app.main:app) and hit it manually or
with curl -- that needs real network, which this test suite deliberately
does not.
"""
from unittest.mock import patch

from fastapi.testclient import TestClient

from app.db import DatabaseUnavailable
from app.main import app

client = TestClient(app)

SAMPLE_ROW = {
    "slug": "northern-cardinal",
    "species": "Cardinalis cardinalis",
    "common_name": "Northern Cardinal",
    "naive_lat_earlier": 41.28, "naive_lon_earlier": -85.46,
    "naive_lat_recent": 41.21, "naive_lon_recent": -86.00,
    "naive_occurrences_earlier": 5100, "naive_occurrences_recent": 5100,
    "naive_shift_km": 45.9, "naive_bearing_degrees": 260.0, "naive_shift_direction": "W",
    "weighted_lat_earlier": 42.17, "weighted_lon_earlier": -86.58,
    "weighted_lat_recent": 41.99, "weighted_lon_recent": -86.50,
    "weighted_cells_earlier": 84, "weighted_cells_recent": 74,
    "weighted_shift_km": 21.0, "weighted_bearing_degrees": 161.0, "weighted_shift_direction": "S",
    "earlier_mean_temp_c": 9.35, "recent_mean_temp_c": 10.05, "temp_delta_c": 0.70,
    "warming_slope_c_per_year": 0.037, "projected_warming_over_30yr_c": 1.11,
    "year_temp_correlation": 0.37,
}


def test_health():
    resp = client.get("/health")
    assert resp.status_code == 200
    assert resp.json() == {"status": "ok"}


@patch("app.main.db.get_all_species")
def test_list_species(mock_get_all):
    mock_get_all.return_value = [
        {"slug": "northern-cardinal", "species": "Cardinalis cardinalis", "common_name": "Northern Cardinal"},
    ]
    resp = client.get("/species")
    assert resp.status_code == 200
    body = resp.json()
    assert len(body) == 1
    assert body[0]["slug"] == "northern-cardinal"


@patch("app.main.db.get_species_by_slug")
def test_get_species_found(mock_get_one):
    # SRS Use Case 5: User Requests Range-Shift Data for a Species
    mock_get_one.return_value = SAMPLE_ROW
    resp = client.get("/species/northern-cardinal")
    assert resp.status_code == 200
    body = resp.json()
    assert body["common_name"] == "Northern Cardinal"
    assert body["shift"]["naive"]["distance_km"] == 45.9
    assert body["shift"]["naive"]["direction"] == "W"
    assert body["shift"]["effort_weighted"]["distance_km"] == 21.0
    assert body["shift"]["effort_weighted"]["direction"] == "S"
    assert body["regional_warming"]["temp_delta_c"] == 0.70
    assert body["earlier_period"]["naive"]["lat"] == 41.28
    assert body["recent_period"]["effort_weighted"]["lon"] == -86.50


@patch("app.main.db.get_species_by_slug")
def test_get_species_not_found(mock_get_one):
    # SRS Use Case 6: User Requests Data for an Unavailable Species
    mock_get_one.return_value = None
    resp = client.get("/species/not-a-real-bird")
    assert resp.status_code == 404
    body = resp.json()
    assert "detail" in body
    assert "not-a-real-bird" in body["detail"]


@patch("app.main.db.get_species_by_slug")
def test_get_species_database_unavailable(mock_get_one):
    # Robustness NFR: a failed DB connection is a clean error, not a crash.
    mock_get_one.side_effect = DatabaseUnavailable("could not connect")
    resp = client.get("/species/northern-cardinal")
    assert resp.status_code == 503
    assert "detail" in resp.json()


@patch("app.main.db.get_all_species")
def test_list_species_database_unavailable(mock_get_all):
    mock_get_all.side_effect = DatabaseUnavailable("could not connect")
    resp = client.get("/species")
    assert resp.status_code == 503


SAMPLE_YEAR_ROWS = [
    {"year": 1995, "lat": 41.5, "lon": -85.5, "species_count": 12},
    {"year": 2005, "lat": 42.5, "lon": -86.5, "species_count": 40},
    {"year": 2025, "lat": 41.5, "lon": -86.5, "species_count": 95},
]


@patch("app.main.db.get_species_grid_points_by_year")
def test_get_species_grid_points_by_year(mock_get_points):
    mock_get_points.return_value = SAMPLE_YEAR_ROWS
    resp = client.get("/species/northern-cardinal/points-by-year")
    assert resp.status_code == 200
    body = resp.json()
    assert body["slug"] == "northern-cardinal"
    assert len(body["points"]) == 3
    assert body["points"][0]["year"] == 1995
    assert body["points"][0]["species_count"] == 12
    assert body["points"][2]["year"] == 2025


@patch("app.main.db.get_species_grid_points_by_year")
def test_get_species_grid_points_by_year_unknown_slug_is_empty_not_404(mock_get_points):
    # Unlike /species/{slug}, this endpoint doesn't validate the slug --
    # it just reflects whatever rows exist (none, for a bad slug).
    mock_get_points.return_value = []
    resp = client.get("/species/not-a-real-bird/points-by-year")
    assert resp.status_code == 200
    assert resp.json()["points"] == []


@patch("app.main.db.get_species_grid_points_by_year")
def test_get_species_grid_points_by_year_database_unavailable(mock_get_points):
    mock_get_points.side_effect = DatabaseUnavailable("could not connect")
    resp = client.get("/species/northern-cardinal/points-by-year")
    assert resp.status_code == 503


SAMPLE_ANNUAL_TEMP_ROWS = [
    {"year": 1995, "mean_annual_temp_c": 9.1, "fitted_temp_c": 9.25, "period": "earlier"},
    {"year": 2010, "mean_annual_temp_c": 9.6, "fitted_temp_c": 9.80, "period": "gap"},
    {"year": 2025, "mean_annual_temp_c": 10.3, "fitted_temp_c": 10.35, "period": "recent"},
]


@patch("app.main.db.get_annual_temp")
def test_get_regional_warming_by_year(mock_get_annual_temp):
    mock_get_annual_temp.return_value = SAMPLE_ANNUAL_TEMP_ROWS
    resp = client.get("/regional-warming/by-year")
    assert resp.status_code == 200
    body = resp.json()
    assert len(body["points"]) == 3
    assert body["points"][0]["year"] == 1995
    assert body["points"][0]["period"] == "earlier"
    assert body["points"][1]["period"] == "gap"
    assert body["points"][2]["fitted_temp_c"] == 10.35


@patch("app.main.db.get_annual_temp")
def test_get_regional_warming_by_year_database_unavailable(mock_get_annual_temp):
    mock_get_annual_temp.side_effect = DatabaseUnavailable("could not connect")
    resp = client.get("/regional-warming/by-year")
    assert resp.status_code == 503
