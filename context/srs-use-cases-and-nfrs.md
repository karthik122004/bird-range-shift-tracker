# SRS -- Use Cases & Non-Functional Requirements (verbatim)

Extracted from `SRS_BirdRangeShiftTracker_2.pdf` v1.0 (Brian Nguyen, Karthik Matli, Salam Elbahri -- CS 4398, Fall 2026). This is the functional/non-functional requirements content only -- Use Cases 1-8 plus the four NFR sections -- kept here so a future session can check real system behavior against the actual requirements without needing the original PDF re-uploaded. See `README.md`'s "Design and Implementation Constraints" bullets and `REPORT_NOTES.md` for the rest of the SRS's context (purpose, scope, audience).

## III. Functional Requirements

### 1. Data Ingestion

The pipeline collects historical bird-sighting and regional temperature records as the foundation for every downstream computation.

#### Use Case 1: Successful Ingestion Run
- **Priority:** Essential
- **Trigger:** Manual or scheduled pipeline run
- **Precondition:** The GBIF and NASA POWER APIs are reachable
- **Basic Path:**
  1. The ingestion script requests bird-occurrence records for each target species and time period from the GBIF API.
  2. The ingestion script requests regional temperature records for the same span from the NASA POWER API.
  3. Records are written to raw data files and loaded into DuckDB.
  4. The pipeline proceeds to the transformation stage.
- **Requirements:** This use case is the default, successful path for any ingestion run.

#### Use Case 2: Data Source Temporarily Unavailable
- **Priority:** Essential
- **Trigger:** Manual or scheduled pipeline run
- **Precondition:** The GBIF or NASA POWER API is slow, rate-limiting, or times out partway through a run
- **Basic Path:**
  1. The ingestion script requests records as in Use Case 1.
  2. A request fails or times out.
  3. The ingestion script retries the failed request up to a fixed retry limit.
  4. If retries are exhausted, the ingestion script stops collecting for that species/period only, keeps whatever records it already gathered, and logs a warning, rather than losing all progress from the run.
- **Requirements:** Ingestion shall never allow a single failed request to discard data already collected earlier in the same run.

### 2. Range-Shift Computation

Once raw data is loaded, the pipeline transforms it into each species' range centroid, shift distance and direction, and correlated warming trend -- correcting for the fact that recorded sightings have grown much faster than the birds themselves.

#### Use Case 3: Compute Species Range Shift
- **Priority:** Essential
- **Trigger:** `dbt run`, following a successful ingestion run
- **Precondition:** Raw occurrence and temperature data has been loaded into DuckDB
- **Basic Path:**
  1. The system bins occurrence records into fixed-size grid cells, per species and time period.
  2. The system computes each species' range centroid for the earlier period and the recent period, both as a simple (naive) average and as an effort-corrected average.
  3. The system computes the distance and compass direction between the earlier-period and recent-period centroids.
  4. The system computes the region's average-temperature change and warming trend over the same span.
  5. The system stores the combined result -- per-species shift plus regional warming -- in a final results table.
- **Requirements:** The final results table shall contain, at minimum, each species' naive and effort-corrected shift distance and direction, alongside the regional temperature trend over the same period.

#### Use Case 4: Low-Sample Grid Cell Excluded From Effort-Corrected Result
- **Priority:** Essential
- **Trigger:** Range-shift computation (Use Case 3)
- **Precondition:** A grid cell has a very small number of total recorded sightings in a given period
- **Basic Path:**
  1. The system computes each grid cell's total sighting count across all target species, as a proxy for local birdwatching activity in that cell.
  2. If a cell's total count falls below a minimum-sample-size threshold, the system excludes that cell from the effort-corrected centroid calculation.
  3. The effort-corrected centroid is computed only from cells that meet the threshold.
- **Requirements:** The system shall not let a grid cell with a very small sample size receive the same weight as a well-sampled cell in the effort-corrected result.

### 3. Results API

Once results are computed, the API serves them to the dashboard.

#### Use Case 5: User Requests Range-Shift Data for a Species
- **Priority:** Essential
- **Trigger:** Dashboard request to the API
- **Precondition:** The requested species exists in the results table
- **Basic Path:**
  1. The dashboard requests range-shift data for a species by name or ID.
  2. The API queries the hosted results table.
  3. The API returns the species' earlier-period and recent-period centroids, the shift distance and direction, and the regional warming trend as JSON.
- **Requirements:** The API shall return a consistent JSON shape for every valid species request.

#### Use Case 6: User Requests Data for an Unavailable Species
- **Priority:** Essential
- **Trigger:** Dashboard request to the API
- **Precondition:** The requested species does not exist in the results table
- **Basic Path:**
  1. The dashboard requests range-shift data for a species by name or ID.
  2. The API does not find a matching record.
  3. The API returns a clear error response rather than a blank or malformed result.
- **Requirements:** The API shall return a clear, documented error response for an invalid or unavailable species request, rather than failing silently.

### 4. Map Dashboard

The dashboard lets a user pick a species and see its range shift visually.

#### Use Case 7: User Views a Species' Range Shift
- **Priority:** Essential
- **Trigger:** User interaction with the dashboard
- **Precondition:** The user has an internet connection and the API is reachable
- **Basic Path:**
  1. The user selects a species from a dropdown or search box.
  2. The dashboard requests that species' data from the API.
  3. The map displays the species' earlier-period centroid and recent-period centroid, along with the shift distance and direction and the regional warming trend.
- **Requirements:** The dashboard shall visually distinguish the earlier-period location from the recent-period location for the selected species.

#### Use Case 8: Dashboard Data Unavailable
- **Priority:** Essential
- **Trigger:** User interaction with the dashboard
- **Precondition:** The API is unreachable, or returns an error for the selected species
- **Basic Path:**
  1. The user selects a species from the dropdown.
  2. The dashboard's request to the API fails or returns an error.
  3. The dashboard displays a clear loading, empty, or error state to the user rather than a blank or broken page.
- **Requirements:** The dashboard shall handle a failed or missing API response without crashing or showing a blank screen.

## IV. Non-Functional Requirements

### 1. Reliability
The pipeline shall retry a failed data-source request before giving up on it, and a single failed request shall not discard data already collected earlier in the same run. Every dbt model in the pipeline shall have automated tests (not-null, unique, accepted-values, and range-shift-specific checks) that must pass before results are considered valid.

### 2. Robustness
The API shall return clear, structured error responses for invalid input (an unknown species, a malformed request) rather than crashing or returning an unhandled exception. The dashboard shall handle a slow, missing, or failed API response with a visible loading or error state rather than an unresponsive page.

### 3. Maintainability
The pipeline's raw, staging, intermediate, and marts layers shall remain separable, so a change to one layer (for example, adding a species or adjusting the effort-correction threshold) does not require rewriting the others. The pipeline shall be re-runnable end-to-end from raw data on demand, without manual data patching.

### 4. Security
The application shall not require or store any user account, password, or personal data, since the dashboard is read-only and the underlying data (bird sightings, temperature records) is already public. The hosted database shall expose only the small, final results table to the API -- never the raw or intermediate pipeline data.
