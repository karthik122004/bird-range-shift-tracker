"""
FastAPI results API for the Bird Range-Shift Tracker.

Implements the SRS's Functional Requirements, section III.3 "Results API":
  - Use Case 5: User Requests Range-Shift Data for a Species
  - Use Case 6: User Requests Data for an Unavailable Species
plus a species-list endpoint to support the dashboard's dropdown (implied
by Use Case 7's "selects a species from a dropdown or search box", not
separately numbered in the SRS).

Also covers the Robustness non-functional requirement: a database that's
unreachable returns a clean 503 with a structured body, not a crash.
"""
from typing import List, Optional

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel

from . import db
from .db import DatabaseUnavailable

app = FastAPI(
    title="Bird Range-Shift Tracker API",
    description="Serves computed range-shift and regional warming data for the tracked bird species.",
    version="1.0.0",
)


class SpeciesListItem(BaseModel):
    slug: str
    species: str
    common_name: str


class PeriodCentroid(BaseModel):
    lat: Optional[float] = None
    lon: Optional[float] = None


class PeriodResult(BaseModel):
    naive: PeriodCentroid
    effort_weighted: PeriodCentroid


class ShiftResult(BaseModel):
    distance_km: Optional[float] = None
    direction: Optional[str] = None


class ShiftByMethod(BaseModel):
    naive: ShiftResult
    effort_weighted: ShiftResult


class RegionalWarming(BaseModel):
    earlier_mean_temp_c: Optional[float] = None
    recent_mean_temp_c: Optional[float] = None
    temp_delta_c: Optional[float] = None
    warming_slope_c_per_year: Optional[float] = None
    projected_warming_over_30yr_c: Optional[float] = None
    year_temp_correlation: Optional[float] = None


class SpeciesRangeShift(BaseModel):
    slug: str
    species: str
    common_name: str
    earlier_period: PeriodResult
    recent_period: PeriodResult
    shift: ShiftByMethod
    regional_warming: RegionalWarming


def _row_to_response(row: dict) -> dict:
    return {
        "slug": row["slug"],
        "species": row["species"],
        "common_name": row["common_name"],
        "earlier_period": {
            "naive": {"lat": row["naive_lat_earlier"], "lon": row["naive_lon_earlier"]},
            "effort_weighted": {"lat": row["weighted_lat_earlier"], "lon": row["weighted_lon_earlier"]},
        },
        "recent_period": {
            "naive": {"lat": row["naive_lat_recent"], "lon": row["naive_lon_recent"]},
            "effort_weighted": {"lat": row["weighted_lat_recent"], "lon": row["weighted_lon_recent"]},
        },
        "shift": {
            "naive": {"distance_km": row["naive_shift_km"], "direction": row["naive_shift_direction"]},
            "effort_weighted": {"distance_km": row["weighted_shift_km"], "direction": row["weighted_shift_direction"]},
        },
        "regional_warming": {
            "earlier_mean_temp_c": row["earlier_mean_temp_c"],
            "recent_mean_temp_c": row["recent_mean_temp_c"],
            "temp_delta_c": row["temp_delta_c"],
            "warming_slope_c_per_year": row["warming_slope_c_per_year"],
            "projected_warming_over_30yr_c": row["projected_warming_over_30yr_c"],
            "year_temp_correlation": row["year_temp_correlation"],
        },
    }


@app.get("/health")
def health():
    return {"status": "ok"}


@app.get("/species", response_model=List[SpeciesListItem])
def list_species():
    """Supports the dashboard's species dropdown/search (Use Case 7)."""
    try:
        return db.get_all_species()
    except DatabaseUnavailable as e:
        raise HTTPException(status_code=503, detail=f"Database unavailable: {e}")


@app.get("/species/{slug}", response_model=SpeciesRangeShift)
def get_species(slug: str):
    """Use Case 5 (species found) / Use Case 6 (species not found)."""
    try:
        row = db.get_species_by_slug(slug)
    except DatabaseUnavailable as e:
        raise HTTPException(status_code=503, detail=f"Database unavailable: {e}")
    if row is None:
        raise HTTPException(status_code=404, detail=f"Species '{slug}' not found")
    return _row_to_response(row)
