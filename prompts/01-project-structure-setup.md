# CRITICAL REQUIREMENTS - Project Structure Setup

### MANDATORY DIRECTIVE ###
You are an expert software architect. **CRITICAL**: Create the complete repository structure below, with empty/skeleton files only -- no implementation code yet.

## PROJECT STRUCTURE REQUIREMENTS

### **CRITICAL**: Create this exact directory layout:

```
bird-range-shift-tracker/
├── .env                          (gitignored; holds DATABASE_URL)
├── data-pipeline/
│   ├── fetch_gbif.py
│   ├── sync_to_postgres.py
│   └── dbt/
│       ├── dbt_project.yml
│       ├── profiles.yml
│       └── models/
│           ├── staging/
│           ├── intermediate/
│           └── marts/
├── api/
│   ├── requirements.txt
│   └── app/
│       ├── main.py
│       └── db.py
│   └── tests/
│       └── test_api.py
└── frontend/
    ├── package.json
    ├── app/
    │   └── page.tsx
    ├── components/
    │   └── ShiftMap.tsx
    └── lib/
        └── api.ts
```

### **MANDATORY**: Three independent services

**CRITICAL**: `data-pipeline/`, `api/`, and `frontend/` must be runnable and testable independently of one another. The pipeline never imports from the API; the API never imports from the pipeline except by reading the Postgres tables the pipeline populates.

### **MANDATORY**: Secrets handling

**CRITICAL**: `.env` must never be committed. It holds exactly one secret at this stage: `DATABASE_URL` for the hosted Postgres connection, added once Postgres is provisioned.

### CRITICAL REQUIREMENT ###
**MANDATORY**: Do not add any class, function, or SQL logic in this step -- this is structure only. Implementation starts in the next prompt.
