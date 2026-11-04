# CRITICAL REQUIREMENTS - Dashboard Page

### MANDATORY DIRECTIVE ###
You are an expert React/Next.js developer. **CRITICAL**: Build `app/page.tsx`, the dashboard's species selector and top-level data-fetching state.

## PAGE REQUIREMENTS

### **CRITICAL**: Species dropdown

**MANDATORY**: Fetch the species list on mount via `getSpeciesList()`, populate a dropdown, and default the selection to the first species once loaded.

### **MANDATORY**: Detail and grid-point fetching

**CRITICAL**: On `selectedSlug` change, fetch both `getSpeciesDetail(slug)` and `getSpeciesGridPointsByYear(slug)` -- these two calls are independent and may run concurrently; neither should block the other.

### **MANDATORY**: Explicit loading/error states

**CRITICAL**: Reset state to a loading indicator at the start of each fetch effect (with a documented `eslint-disable-next-line react-hooks/set-state-in-effect`, since this is the standard, correct data-fetching pattern, not a bug), and show a clear "can't reach the API" message on failure -- never a silently blank panel.

### **MANDATORY**: Remount the map on species change

**CRITICAL**: Pass a `key` prop to the map component derived from the selected species and the active centroid method (e.g. `` `${slug}-${method}` ``) -- this forces a clean remount instead of relying on an internal reset effect inside the map component, which is simpler and avoids a whole category of stale-animation-state bugs.

### CRITICAL REQUIREMENT ###
**MANDATORY**: This file owns all top-level fetching and selection state -- the map component below it must be a pure function of the props this page passes down, with no fetching logic of its own.
