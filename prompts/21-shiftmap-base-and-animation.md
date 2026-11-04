# CRITICAL REQUIREMENTS - Shift Map: Base Map and Centroid Animation

### MANDATORY DIRECTIVE ###
You are an expert React/Leaflet developer. **CRITICAL**: Build the base of `components/ShiftMap.tsx` -- the map itself, the earlier/recent centroid markers, and an animated blend between them.

## MAP REQUIREMENTS

### **CRITICAL**: SSR constraint

**MANDATORY**: Leaflet touches `window` at module load time. This component must be loaded via `next/dynamic` with `ssr: false` wherever it is used -- a normal static import will break the build.

### **MANDATORY**: Basemap

**CRITICAL**: Use a plain, low-clutter tile layer that needs no API key -- Esri's World Light Gray Canvas (`server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}`, `maxZoom: 16`). Avoid the default OSM standard tiles (too visually busy with POI icons and landuse fill) and CartoDB Positron (now requires an API key).

### **MANDATORY**: Stacking-context isolation

**CRITICAL**: Apply Tailwind's `isolate` class to the map's outer wrapper `div` -- Leaflet's internal controls use z-index values up to 1000, which otherwise leak above sibling page UI like a species dropdown.

### **MANDATORY**: Centroid markers and animated blend

**CRITICAL**: Render both the earlier and recent centroid as distinct markers, a dashed line between them, and a third marker that animates along a linear interpolation (`lerp`) between the two over a fixed duration, driven by a `progress` state (0-100%) and a "Play shift" button with a manual scrub slider.

### **MANDATORY**: Stable map-fitting

**CRITICAL**: Memoize the bounds passed to a `FitBounds` helper on primitive/stable values, not a freshly-constructed array literal, and compute them from the **full, final dataset** -- never a progressively animating or filtered subset -- or the map will re-fit itself on every animation frame.

### CRITICAL REQUIREMENT ###
**MANDATORY**: This file's animation state must be completely independent of any year-slider state added later -- the shift-blend animation and the year-reveal animation must be two separate state machines that do not interfere with each other.
