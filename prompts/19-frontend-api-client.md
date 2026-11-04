# CRITICAL REQUIREMENTS - Frontend API Client

### MANDATORY DIRECTIVE ###
You are an expert TypeScript/React developer. **CRITICAL**: Build `lib/api.ts`, the single file through which the frontend is allowed to talk to the backend.

## API CLIENT REQUIREMENTS

### **CRITICAL**: Typed request wrapper

**MANDATORY**: A generic `request<T>(path): Promise<T>` function that constructs the full URL from a single base-URL constant, performs the fetch, and throws a typed `ApiError` on a non-2xx response or a network failure.

### **MANDATORY**: One typed function per endpoint

**CRITICAL**:
- `getSpeciesList(): Promise<SpeciesListItem[]>`
- `getSpeciesDetail(slug): Promise<SpeciesRangeShift>`
- `getSpeciesGridPointsByYear(slug): Promise<SpeciesGridPointsByYear>`

### **MANDATORY**: TypeScript interfaces matching the API exactly

**CRITICAL**: Define `SpeciesListItem`, `SpeciesRangeShift` (with nested naive/weighted centroid and shift sub-objects, and regional warming fields), `YearGridPoint`, and `SpeciesGridPointsByYear` -- field names and nesting must match the FastAPI response models exactly, field for field.

### CRITICAL REQUIREMENT ###
**MANDATORY**: No component anywhere in the frontend may call `fetch()` directly against the API -- every request goes through one of this file's typed functions, so the response shape is enforced in exactly one place.
