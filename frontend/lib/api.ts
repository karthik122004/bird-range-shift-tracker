// Thin client for the FastAPI backend (api/app/main.py). Types here mirror
// that file's pydantic response models exactly -- keep the two in sync if
// the API shape ever changes.

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000";

export interface SpeciesListItem {
  slug: string;
  species: string;
  common_name: string;
}

export interface PeriodCentroid {
  lat: number | null;
  lon: number | null;
}

export interface PeriodResult {
  naive: PeriodCentroid;
  effort_weighted: PeriodCentroid;
}

export interface ShiftResult {
  distance_km: number | null;
  direction: string | null;
}

export interface ShiftByMethod {
  naive: ShiftResult;
  effort_weighted: ShiftResult;
}

export interface RegionalWarming {
  earlier_mean_temp_c: number | null;
  recent_mean_temp_c: number | null;
  temp_delta_c: number | null;
  warming_slope_c_per_year: number | null;
  projected_warming_over_30yr_c: number | null;
  year_temp_correlation: number | null;
}

export interface SpeciesRangeShift {
  slug: string;
  species: string;
  common_name: string;
  earlier_period: PeriodResult;
  recent_period: PeriodResult;
  shift: ShiftByMethod;
  regional_warming: RegionalWarming;
}

export interface YearGridPoint {
  year: number;
  lat: number;
  lon: number;
  species_count: number;
}

export interface SpeciesGridPointsByYear {
  slug: string;
  points: YearGridPoint[];
}

export interface AnnualTempPoint {
  year: number;
  mean_annual_temp_c: number;
  fitted_temp_c: number;
  period: "earlier" | "gap" | "recent";
}

export interface AnnualTempSeries {
  points: AnnualTempPoint[];
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

async function request<T>(path: string): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_BASE_URL}${path}`);
  } catch {
    // fetch itself throws on network failure / CORS / server not running --
    // there's no response object at all in that case.
    throw new ApiError(
      "Can't reach the API. Is the FastAPI server running on port 8000?",
      0,
    );
  }

  if (!res.ok) {
    let detail = res.statusText;
    try {
      const body = (await res.json()) as { detail?: string };
      if (body?.detail) detail = body.detail;
    } catch {
      // response wasn't JSON -- keep the plain status text.
    }
    throw new ApiError(detail, res.status);
  }

  return res.json() as Promise<T>;
}

export function getSpeciesList(): Promise<SpeciesListItem[]> {
  return request<SpeciesListItem[]>("/species");
}

export function getSpeciesDetail(slug: string): Promise<SpeciesRangeShift> {
  return request<SpeciesRangeShift>(`/species/${encodeURIComponent(slug)}`);
}

export function getSpeciesGridPointsByYear(slug: string): Promise<SpeciesGridPointsByYear> {
  // Supplementary data (real sighting-density grid cells, not one of the
  // SRS's numbered endpoints) -- callers should treat a failure here as
  // "skip the scatter layer," not as a reason to show a page-level error.
  return request<SpeciesGridPointsByYear>(
    `/species/${encodeURIComponent(slug)}/points-by-year`,
  );
}

export function getAnnualTemp(): Promise<AnnualTempSeries> {
  // Region-wide, not species-specific -- one shared series regardless of
  // which species is selected, so WarmingTrendChart fetches this once on
  // mount rather than re-fetching per species like the two functions above.
  return request<AnnualTempSeries>("/regional-warming/by-year");
}
