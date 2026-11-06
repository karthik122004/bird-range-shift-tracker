"""
Tests for fetch_gbif.py's Use Case 2 behavior (SRS): a data-source
request that exhausts its retries must not discard data already
collected earlier in the same run. Also exercises the year-by-year fix
from the "Update 2026-11-03" note in fetch_gbif.py's module docstring --
one bad year shouldn't take out the rest of the period's years.

Network is mocked throughout -- no live calls to GBIF.
"""
from unittest.mock import patch

import requests

from ingestion.fetch_gbif import MAX_RETRIES, _fetch_year, fetch_species_period


def _occurrence(gbif_id, year):
    return {
        "gbifID": gbif_id,
        "species": "Test species",
        "decimalLatitude": 40.0,
        "decimalLongitude": -85.0,
        "eventDate": f"{year}-01-01",
        "year": year,
        "basisOfRecord": "OBSERVATION",
        "individualCount": 1,
    }


def test_fetch_year_keeps_records_from_pages_before_a_failure():
    """A year whose later page fails after retries should still return
    whatever records its earlier page(s) already gathered, not raise."""
    first_page = {
        "results": [_occurrence(i, 2000) for i in range(300)],
        "endOfRecords": False,
        "count": 1000,
    }
    call_count = {"n": 0}

    def fake_get(url, params=None, timeout=None):
        call_count["n"] += 1
        if params["offset"] == 0:
            class R:
                def raise_for_status(self):
                    pass

                def json(self):
                    return first_page

            return R()
        raise requests.exceptions.ConnectionError("simulated failure")

    with patch("time.sleep", lambda s: None), patch("requests.get", side_effect=fake_get):
        records, total = _fetch_year(taxon_key=123, year=2000, year_cap=1000)

    assert len(records) == 300  # page 1's records were kept, not discarded
    assert total == 1000  # GBIF's reported total was still recorded
    assert call_count["n"] == 1 + MAX_RETRIES  # 1 good page + exhausted retries on the next


def test_fetch_species_period_keeps_other_years_when_one_year_fails():
    fail_year = 1997

    def fake_get(url, params=None, timeout=None):
        year = int(params["year"])
        if year == fail_year:
            raise requests.exceptions.Timeout("simulated timeout")

        class R:
            def raise_for_status(self):
                pass

            def json(self):
                return {
                    "results": [_occurrence(f"{year}-1", year)],
                    "endOfRecords": True,
                    "count": 1,
                }

        return R()

    with patch("time.sleep", lambda s: None), patch("requests.get", side_effect=fake_get):
        records, total = fetch_species_period(taxon_key=123, period_years="1995,1998")

    years_present = {r["year"] for r in records}
    assert fail_year not in years_present
    assert years_present == {1995, 1996, 1998}  # the other 3 years weren't taken out
