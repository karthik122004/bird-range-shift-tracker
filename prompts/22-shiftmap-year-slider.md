# CRITICAL REQUIREMENTS - Shift Map: Year Slider Addition

### MANDATORY DIRECTIVE ###
You are an expert React developer. **CRITICAL**: Extend `components/ShiftMap.tsx` with a year slider that cumulatively reveals real sighting-density grid points as the user drags it, built on top of the base map from the previous prompt without modifying its animation logic.

## YEAR SLIDER REQUIREMENTS

### **CRITICAL**: New prop

**MANDATORY**: Accept an optional `yearPoints: SpeciesGridPointsByYear | null` prop from the parent page -- this component must not fetch grid points itself.

### **MANDATORY**: Cumulative, stateless reveal logic

**CRITICAL**:

```ts
const visiblePoints = useMemo(
  () => (yearPoints ? yearPoints.points.filter(p => p.year <= selectedYear) : []),
  [yearPoints, selectedYear]
);
```

Recomputed fresh from the current slider value on every render -- dragging forward reveals new points, dragging back hides them, with no history or bookkeeping required.

### **MANDATORY**: Full continuous range, including the gap

**CRITICAL**: The slider must span the full 1995-2025 range continuously. Do not skip the 2006-2014 gap years -- they must remain selectable and simply show no new points, honestly reflecting the pipeline's two fixed sampling windows rather than hiding the gap.

### **MANDATORY**: Area-proportional marker size

**CRITICAL**: Scale each grid-cell marker's radius by the square root of its sighting count (e.g. `radius = min(16, 3 + sqrt(count) * 1.1)`), not linearly -- linear scaling makes high-count cells visually overwhelming.

### **MANDATORY**: No effort filtering, no impact on the shift animation

**CRITICAL**: Render every point in `yearPoints` with no `meets_min_effort`-style filtering, and do not let this feature's state touch the `progress`/`playing` state from the base shift animation in any way.

### CRITICAL REQUIREMENT ###
**MANDATORY**: Memoize the bounds used for fitting the map on the **full** `yearPoints` dataset, not on `visiblePoints` -- fitting bounds to a shrinking/growing filtered set would cause the map to re-zoom on every slider tick.
