# Bird Range-Shift Tracker

[![API tests](https://github.com/karthik122004/bird-range-shift-tracker/actions/workflows/api-tests.yml/badge.svg)](https://github.com/karthik122004/bird-range-shift-tracker/actions/workflows/api-tests.yml)
[![Data pipeline (dbt)](https://github.com/karthik122004/bird-range-shift-tracker/actions/workflows/dbt-pipeline.yml/badge.svg)](https://github.com/karthik122004/bird-range-shift-tracker/actions/workflows/dbt-pipeline.yml)
[![Frontend checks](https://github.com/karthik122004/bird-range-shift-tracker/actions/workflows/frontend-checks.yml/badge.svg)](https://github.com/karthik122004/bird-range-shift-tracker/actions/workflows/frontend-checks.yml)

> This file describes the Bird Range-Shift Tracker project. For the real SRS use cases and non
> functional requirements, for a dated log of findings from development, and for how the results
> were verified, see the [context folder](./context/). For the AI assisted build prompts, see the
> [prompts folder](./prompts/).

## Purpose

The Bird Range-Shift Tracker is a data pipeline and web dashboard that measures how the geographic
range of several bird species has shifted over time. As regional temperatures rise, many species
gradually move toward higher latitudes in search of conditions they can survive in. This project
estimates that movement for a small set of well observed species in the upper Midwest and compares
it against the region's own warming trend.

Conservation organizations, including the National Audubon Society, study this same relationship to
guide where limited conservation resources are spent. This project builds a smaller working version
of that idea using public data.

## System Architecture

The system is organized into three layers. Python ingestion scripts collect two kinds of records.
Bird occurrence records come from GBIF, a public database of sightings logged by birdwatchers
worldwide. Regional temperature records come from NASA POWER, a public NASA data source.

The ingested records are loaded into DuckDB. The dbt tool then transforms the data through three
stages. The staging layer types and cleans the raw records. The intermediate layer bins records by
grid cell and corrects for the growth in observer activity over time. The marts layer computes each
species centroid for an earlier period and a recent period, the distance and direction between the
two centroids, and the region's warming trend.

Only the marts layer is pushed to a hosted Postgres database. A FastAPI service reads this database
directly and exposes the results as JSON. A Next.js dashboard calls this API and renders the
results on an interactive map built with Leaflet, along with supporting charts.

## Methodology

The core calculation for each species is a comparison of two centroids. A centroid is computed as
a weighted average location across the grid cells where a species was observed. One centroid uses
sightings from an earlier period. A second centroid uses sightings from a recent period. The
distance and the compass direction between these two centroids describe the species range shift.

Because birdwatcher activity has grown substantially since the earlier period, raw sighting counts
are not compared directly. Each grid cell's share of the total observations across all tracked
species in that cell and period is used instead, so that growth in the number of observers is not
mistaken for a change in a species range.

The region's warming trend is computed as a linear fit of mean annual temperature against year.
This produces a single warming rate for the whole region, which is reported alongside every
species shift so a reader can compare the two figures directly. The project does not claim a
statistical link between the two values. It presents them side by side for the reader to
interpret.

A complete description of these algorithms, including the exact formulas used, is provided in the
context folder and in the structure and algorithms document included with the final archive.

## Technology Stack

| Layer | Technology |
|---|---|
| Data sources | GBIF and NASA POWER |
| Ingestion | Python |
| Transformation | DuckDB and dbt |
| Automation | GitHub Actions |
| Database | Hosted Postgres |
| API | FastAPI |
| Dashboard | Next.js, TypeScript, and Leaflet |
| Testing | pytest and dbt tests |

## Testing and Verification

The project includes automated tests at each layer. The ingestion scripts and the API are tested
with pytest. The data transformations are tested with dbt's own schema tests. Three continuous
integration workflows run these tests automatically on GitHub Actions.

Internal correctness was checked using print statement instrumentation, direct inspection of the
database, and these automated test suites. The accuracy of the computed shifts was separately
checked against published literature documenting real range changes for the same species. The
context folder contains a complete description of this process.

## Repository Guide

The prompts folder contains the sequence of prompts used to build this project with AI assistance.
The context folder contains the project's requirements extracted from the SRS, a dated log of
findings made during development, and the verification approach described above.

## Deployment

The dashboard is deployed on Vercel. The API is deployed on Render. The Render instance runs on a
free tier and may take up to a minute to respond after a period of inactivity.
