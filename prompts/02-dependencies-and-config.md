# CRITICAL REQUIREMENTS - Dependencies and Configuration

### MANDATORY DIRECTIVE ###
You are an expert in Python and Node tooling. **CRITICAL**: Configure every dependency manifest and config file needed before any real code is written.

## DEPENDENCY REQUIREMENTS

### **CRITICAL**: data-pipeline dependencies (requirements.txt at repo root or data-pipeline/)

`dbt-duckdb`, `duckdb`, `pandas`, `requests`, `python-dotenv`, `pg8000`

### **MANDATORY**: api/requirements.txt

**CRITICAL**: `fastapi`, `uvicorn`, `pg8000`, `python-dotenv`, `pytest`, `httpx`. Pin `pg8000` to a specific recent version explicitly -- do not leave it unpinned, to avoid silently picking up an old, less-robust release later.

### **MANDATORY**: frontend/package.json dependencies

**CRITICAL**: `next`, `react`, `react-dom`, `react-leaflet`, `leaflet`, plus devDependencies for `typescript` and `tailwindcss`.

### **MANDATORY**: dbt_project.yml

**CRITICAL**: Project name matching the repo, profile name referencing the DuckDB adapter, and per-folder materialization: `staging` as `view`, `intermediate` as `view`, `marts` as `table`.

### **MANDATORY**: profiles.yml

**CRITICAL**: A single `dev` target using the `duckdb` adapter, pointing at a local `.duckdb` file path relative to the dbt project -- never a network database at this layer.

### CRITICAL REQUIREMENT ###
**MANDATORY**: Every dependency listed above must have a documented reason to exist in this file -- no speculative additions "just in case."
