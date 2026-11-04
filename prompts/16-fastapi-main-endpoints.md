# CRITICAL REQUIREMENTS - FastAPI Main Endpoints

### MANDATORY DIRECTIVE ###
You are an expert Python backend developer. **CRITICAL**: Build `main.py`, the FastAPI app exposing exactly three read-only endpoints over the two hosted Postgres tables.

## ENDPOINT REQUIREMENTS

### **CRITICAL**: `GET /species`

**MANDATORY**: Returns a minimal list (slug, species, common_name) for the dashboard's dropdown, ordered by common name.

### **MANDATORY**: `GET /species/{slug}`

**CRITICAL**: Returns the full range-shift detail for one species as a structured Pydantic response (naive and weighted centroid/shift sub-objects, regional warming context). Returns `404` if the slug does not exist.

### **MANDATORY**: `GET /species/{slug}/points-by-year`

**CRITICAL**: Returns the list of year/lat/lon/species_count grid points for one species. Returns an **empty list**, not a `404`, for an unknown slug -- this endpoint is a supplementary display detail; the main detail endpoint is what tells the caller whether the slug is real.

### **MANDATORY**: CORS

**CRITICAL**: `CORSMiddleware` allowing only `http://localhost:3000` and `http://127.0.0.1:3000`, `GET` methods only.

### **MANDATORY**: Error handling

**CRITICAL**: Any database failure raised as `DatabaseUnavailable` from the db layer must become a clean `503`, never an unhandled `500` traceback reaching the client.

### CRITICAL REQUIREMENT ###
**MANDATORY**: This file contains zero calculation logic -- it only validates requests, calls the db layer, and reshapes already-computed rows into response models.
