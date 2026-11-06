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
import os
from typing import List, Optional

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from . import db
from .db import DatabaseUnavailable

app = FastAPI(
    title="Bird Range-Shift Tracker API",
    description="Serves computed range-shift and regional warming data for the tracked bird species.",
    version="1.0.0",
)

# The Next.js dev server runs on a different origin (localhost:3000 vs this
# API's localhost:8000), so without this the browser blocks every request
# with a CORS error before it even reaches these routes.
app.add_middleware(
    CORSMiddleware,
    # Always allow local dev; add the deployed frontend's origin(s) via
    # ALLOWED_ORIGINS (comma-separated) on whatever host runs this --
    # e.g. ALLOWED_ORIGINS=https://bird-range-shift-tracker.vercel.app
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        *[o.strip() for o in os.environ.get("ALLOWED_ORIGINS", "").split(",") if o.strip()],
    ],
    allow_methods=["GET"],
    allow_headers=["*"],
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


class YearGridPoint(BaseModel):
    year: int
    lat: float
    lon: float
    species_count: int


class SpeciesGridPointsByYear(BaseModel):
    """Real sighting-density grid cells for one species, one row per
    individual year -- not one of the SRS's numbered use cases, built to
    support the dashboard's year slider (see Use Case 7/8's map
    requirement). The frontend filters this client-side by year <=
    slider position for the cumulative-reveal effect."""
    slug: str
    points: List[YearGridPoint]


class AnnualTempPoint(BaseModel):
    year: int
    mean_annual_temp_c: float
    fitted_temp_c: float
    period: str


class AnnualTempSeries(BaseModel):
    """Year-by-year regional temperature, with a fitted trend-line value
    per year -- not one of the SRS's numbered use cases, built so the
    dashboard can chart the actual warming trend (point-by-point, with a
    fitted line) instead of only the two-period summary already embedded
    in each species' regional_warming block. Not species-specific: one
    series, shared across every species."""
    points: List[AnnualTempPoint]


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


@app.get("/regional-warming/by-year", response_model=AnnualTempSeries)
def get_regional_warming_by_year():
    """Year-by-year regional temperature series with a fitted trend line
    -- the row-level companion to the earlier/recent summary already in
    every /species/{slug} response's regional_warming block. Not
    species-specific and not one of the SRS's numbered use cases; powers
    the warming-trend chart (see <frontend>/components/WarmingTrendChart.tsx)."""
    try:
        rows = db.get_annual_temp()
    except DatabaseUnavailable as e:
        raise HTTPException(status_code=503, detail=f"Database unavailable: {e}")
    return {"points": rows}


@app.get("/species/{slug}/points-by-year", response_model=SpeciesGridPointsByYear)
def get_species_grid_points_by_year(slug: str):
    """Real sighting-density grid cells behind the centroid, one row per
    individual year -- what the dashboard's year slider plots as a
    cumulative scatter alongside the centroid-to-centroid shift line. Not
    one of the SRS's numbered use cases; supports the map requirement in
    Use Case 7/8. Always 200 (an unknown slug just comes back with an
    empty list) -- /species/{slug} above is what tells the caller whether
    the slug itself is valid."""
    try:
        rows = db.get_species_grid_points_by_year(slug)
    except DatabaseUnavailable as e:
        raise HTTPException(status_code=503, detail=f"Database unavailable: {e}")
    return {
        "slug": slug,
        "points": [
            {"year": r["year"], "lat": r["lat"], "lon": r["lon"], "species_count": r["species_count"]}
            for r in rows
        ],
    }
