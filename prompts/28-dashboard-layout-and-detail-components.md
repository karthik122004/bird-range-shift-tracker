# CRITICAL REQUIREMENTS - Dashboard Layout & Species Detail Components

### MANDATORY DIRECTIVE ###
You are an expert Next.js/React developer. **CRITICAL**: Turn the single-column dashboard into a two-column layout with real species context, a cross-species comparison chart, and a year-by-year warming chart, plus a build-time Open Graph image and an honest "where is this headed" projection on the map.

## PAGE LAYOUT

### **CRITICAL**: Widen the page, not the prose

**MANDATORY**: Widen `<main>` from `max-w-4xl` to `max-w-7xl` so there's room for a sidebar, but wrap the header and `AboutSection` in their own `max-w-3xl` div so narrative text doesn't stretch to an uncomfortable line length -- only the data sections (map, stat tiles, charts) should use the full width.

### **MANDATORY**: Two-column species-detail grid

**CRITICAL**: On the species-detail panel, use `grid gap-6 lg:grid-cols-[1fr_360px] lg:items-start` -- the map/fact-card side gets the flexible column, the stat tiles get a fixed 360px sidebar, and `items-start` stops grid's default stretch-to-match-tallest from forcing both columns to the same height. Falls back to a single stacked column below the `lg` breakpoint.

## NEW COMPONENTS

### **CRITICAL**: `SpeciesFactCard.tsx`

**MANDATORY**: Photo + a few sentences of real-world context per species, keyed by the same `slug` the API uses, sourced from a new static `lib/speciesInfo.ts` -- the computed API response only knows centroids/shift/warming numbers, never what the bird looks like or why it's in this study. Use `next/image` with `fill` + `sizes`, and add the photo host to `next.config.ts`'s `images.remotePatterns` (e.g. `upload.wikimedia.org`) -- `next/image` refuses to optimize a remote host that isn't allow-listed.

### **MANDATORY**: `AboutSection.tsx`

**CRITICAL**: A collapsed-by-default disclosure panel for "why this matters" context -- defaults closed so the dashboard reads as a dashboard first, expandable for anyone who wants the real-world framing.

### **MANDATORY**: `SpeciesComparison.tsx`

**CRITICAL**: Horizontal bar chart comparing shift distance across whichever species the user toggles on, for whichever method (naive/effort-weighted) is currently selected. One hue, direct end-labels on each bar, no legend -- and that hue (`--compare-accent`) must be visually distinct from the map's earlier/recent/blend palette, since this chart isn't part of that encoding and reusing those colors would misleadingly imply a connection to period or blend.

### **MANDATORY**: `WarmingTrendChart.tsx`

**CRITICAL**: Fetches its own data from `GET /regional-warming/by-year` on mount (region-wide, not species-specific, so it doesn't take data as a prop from the species-detail fetch). Hand-rolled SVG, fixed viewBox scaled responsively, no charting library -- same approach as `SpeciesComparison.tsx`. Solid line + end-dot for the *measured* series; dashed, muted-ink line for the *fitted* OLS trend -- echoing the existing solid-measured/dashed-derived visual language from the map's real centroids vs. the illustrative projection marker below. Compute the OLS slope and Pearson r client-side from the same `(year, mean_annual_temp_c)` pairs the chart already has, using the identical formula the dbt model applies server-side, so the caption doesn't need a second endpoint.

## MAP PROJECTION MARKER

### **CRITICAL**: Extrapolate from the species' own real movement, not a guess

**MANDATORY**: Compute the real initial bearing from the earlier centroid to the recent centroid (standard great-circle bearing formula), then project a destination point along that same bearing for `PROJECTION_YEARS` (30, matching the existing `projected_warming_over_30yr_c` field so both numbers on screen share one honest time horizon) at the species' own observed shift rate -- real distance divided by the roughly 20-year gap between the two sampling periods' *centers*, not the 30-year span between the periods' outer edges.

### **MANDATORY**: Render it as visibly NOT a real observation

**CRITICAL**: A distinct hue, never reused from the earlier/recent/blend palette, and a hollow dashed, slowly-rotating ring (a `.projection-marker` class in `globals.css`), never a filled solid dot like the two real period centroids -- it must read at a glance as an extrapolation, not a third measured point. The caption below the map must say in plain words that this is a linear extrapolation, not a species distribution model.

## OPEN GRAPH IMAGE

### **MANDATORY**: `app/opengraph-image.tsx`, generated at build time

**CRITICAL**: Build with `next/og`'s `ImageResponse`, `1200x630`. **Do not hotlink a real species photo into it** -- that would make the share image's build-time success depend on an external fetch (Wikimedia) succeeding, which is exactly the kind of fragile build dependency a share image must not have. Use a small branded illustration instead, built from the same visual language as the real map: a solid "earlier" dot, a solid "recent" dot, and a dashed "projection" dot, connected the same way they are on the actual map.

### CRITICAL REQUIREMENT ###
**MANDATORY**: Every new color token (comparison-chart accent, trend-chart accent, chart gridline, projection color) needs both a light-mode and a dark-mode value in `globals.css` -- check both before calling any of this done, since a color that only got a light-mode definition will silently fall back to an unstyled default under `prefers-color-scheme: dark`.
