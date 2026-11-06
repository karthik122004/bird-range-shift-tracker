"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import L from "leaflet";
import {
  CircleMarker,
  MapContainer,
  Marker,
  Polyline,
  Popup,
  TileLayer,
  useMap,
} from "react-leaflet";
import "leaflet/dist/leaflet.css";
import type { SpeciesGridPointsByYear, SpeciesRangeShift } from "@/lib/api";
import Tilt3D from "./Tilt3D";

export type Method = "naive" | "effort_weighted";

interface ShiftMapProps {
  data: SpeciesRangeShift;
  method: Method;
  // Real sighting-density grid cells, one entry per individual year,
  // fetched separately from `data` (see page.tsx) and shared across both
  // methods -- a cell's raw sighting count doesn't change based on the
  // naive/effort-weighted toggle, only the computed centroid does.
  // Optional/nullable because it's supplementary: the map still works
  // with just the two centroids if this hasn't loaded yet or failed to.
  yearPoints?: SpeciesGridPointsByYear | null;
}

const ANIMATION_MS = 2600;
const YEAR_ANIMATION_MS = 6000;

// The two sampling windows this whole project is scoped to -- there's a
// real 9-year gap (2006-2014) with zero data in between, by design (see
// REPORT_NOTES.md). The year slider spans the full range anyway rather
// than skipping the gap, so dragging through it honestly shows nothing
// happening, instead of hiding that the gap exists.
const EARLIER_START = 1995;
const EARLIER_END = 2005;
const RECENT_START = 2015;
const RECENT_END = 2025;
const YEAR_MIN = EARLIER_START;
const YEAR_MAX = RECENT_END;
// Midpoint of the recent sampling window -- the real shift distance
// spans roughly this year to the earlier period's own midpoint (see
// PERIOD_CENTER_GAP_YEARS), and it's also the natural "now" to project
// PROJECTION_YEARS forward from for the illustrative marker below.
const RECENT_CENTER_YEAR = Math.round((RECENT_START + RECENT_END) / 2);

const COLOR_EARLIER = "#475569";
const COLOR_RECENT = "#ea580c";
const COLOR_BLEND = "#16a34a";
// A distinct hue (violet, not reused from naive/recent/blend) for the
// illustrative 2050 projection below -- deliberately NOT one of the "real
// observation" colors above, so it reads at a glance as a different kind
// of thing (an extrapolation) rather than a third real data point.
const COLOR_PROJECTION = "#6250d6";

// How far forward the illustrative projection marker extrapolates --
// matches the 30-year horizon `regional_warming.projected_warming_over_30yr_c`
// already uses, so the two numbers on screen share one honest, consistent
// time window instead of two different ones.
const PROJECTION_YEARS = 30;
// The real shift distance covers the gap between the two sampling
// periods' CENTERS (~2000 to ~2020), not their edges -- 20 years, not the
// 30-year span from EARLIER_START to RECENT_END.
const PERIOD_CENTER_GAP_YEARS = 20;

// Eased rather than constant-speed, so the auto-play animation
// accelerates out of the earlier centroid and settles into the recent
// one instead of moving at a flat, mechanical speed the whole way.
// Manual scrubbing (dragging the slider by hand) stays linear on
// purpose -- a scrubber should move exactly as far as you drag it.
function easeInOutCubic(t: number) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

type Pt = [number, number];

function quadBezierPoint(p0: Pt, p1: Pt, p2: Pt, t: number): Pt {
  const mt = 1 - t;
  return [
    mt * mt * p0[0] + 2 * mt * t * p1[0] + t * t * p2[0],
    mt * mt * p0[1] + 2 * mt * t * p1[1] + t * t * p2[1],
  ];
}

// Bows the straight earlier->recent line into a gentle arc, like a
// flight path on a route map -- purely a visual device for legibility.
// The real data behind it is still just two point centroids; there's no
// curved "route" a bird actually took. The control point sits
// perpendicular to the line, offset by a fraction of the line's own
// length, so the bow scales naturally regardless of species or zoom.
function arcControlPoint(p0: Pt, p2: Pt): Pt {
  const mid: Pt = [(p0[0] + p2[0]) / 2, (p0[1] + p2[1]) / 2];
  const d: Pt = [p2[0] - p0[0], p2[1] - p0[1]];
  const len = Math.hypot(d[0], d[1]) || 1;
  const perp: Pt = [-d[1] / len, d[0] / len];
  const bow = len * 0.18;
  return [mid[0] + perp[0] * bow, mid[1] + perp[1] * bow];
}

function sampleArc(p0: Pt, p1: Pt, p2: Pt, steps: number): Pt[] {
  const pts: Pt[] = [];
  for (let i = 0; i <= steps; i++) pts.push(quadBezierPoint(p0, p1, p2, i / steps));
  return pts;
}

const EARTH_RADIUS_KM = 6371;
const toRad = (deg: number) => (deg * Math.PI) / 180;
const toDeg = (rad: number) => (rad * 180) / Math.PI;

// Initial great-circle bearing from p1 to p2, in degrees (0 = north,
// clockwise). Used to point the projection in the same direction this
// species' range has actually been moving, rather than guessing.
function bearingBetween(p1: Pt, p2: Pt): number {
  const lat1 = toRad(p1[0]);
  const lat2 = toRad(p2[0]);
  const dLon = toRad(p2[1] - p1[1]);
  const y = Math.sin(dLon) * Math.cos(lat2);
  const x =
    Math.cos(lat1) * Math.sin(lat2) -
    Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLon);
  return (toDeg(Math.atan2(y, x)) + 360) % 360;
}

// Great-circle destination point, starting at `start`, traveling
// `distanceKm` along initial bearing `bearingDeg`. Standard spherical
// destination-point formula (same one GPS/mapping libraries use) --
// accurate enough at this scale (a few hundred km) for an illustrative
// projection; it is not modeling anything about bird movement itself.
function destinationPoint(start: Pt, bearingDeg: number, distanceKm: number): Pt {
  const lat1 = toRad(start[0]);
  const lon1 = toRad(start[1]);
  const brng = toRad(bearingDeg);
  const dR = distanceKm / EARTH_RADIUS_KM;
  const lat2 = Math.asin(
    Math.sin(lat1) * Math.cos(dR) + Math.cos(lat1) * Math.sin(dR) * Math.cos(brng),
  );
  const lon2 =
    lon1 +
    Math.atan2(
      Math.sin(brng) * Math.sin(dR) * Math.cos(lat1),
      Math.cos(dR) - Math.sin(lat1) * Math.sin(lat2),
    );
  return [toDeg(lat2), toDeg(lon2)];
}

// A frameless divIcon with an expanding "radar ping" ring behind a solid
// core -- used for the two fixed period centroids, which should read as
// steadily "alive" landmarks rather than something actively moving.
function pulseIcon(color: string, size: number) {
  return L.divIcon({
    className: "",
    html: `<div class="pulse-marker">
      <div class="pulse-ring" style="background:${color}"></div>
      <div class="pulse-core" style="background:${color}"></div>
    </div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

// A tighter, non-pulsing glow for the marker that's already in motion --
// a slow expanding ring trailing behind a moving dot would look like a
// rendering glitch rather than a deliberate effect.
function cometIcon(color: string, size: number) {
  return L.divIcon({
    className: "",
    html: `<div class="comet-core" style="background:${color};width:100%;height:100%"></div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

// Hollow dashed ring, not a filled dot -- see the .projection-marker note
// in globals.css for why. Used only for the illustrative 2050 projection.
function projectionIcon(color: string, size: number) {
  return L.divIcon({
    className: "",
    html: `<div class="projection-marker" style="--projection-color:${color}"></div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

// Area-proportional (sqrt) radius so a cell with 4x the sightings doesn't
// look 4x as wide -- sqrt keeps the visual *area* roughly proportional to
// count instead, which is the standard way to avoid exaggerating small
// differences in a scatter like this.
function radiusForCount(count: number) {
  return Math.min(16, 3 + Math.sqrt(count) * 1.1);
}

function fmtKm(km: number | null) {
  return km == null ? "—" : km.toFixed(1);
}

// Recenters/refits the map whenever the two centroids actually change
// (new species or method), but NOT on every animation frame -- that part
// matters, see the note on earlierPt/recentPt below.
function FitBounds({ points }: { points: Pt[] }) {
  const map = useMap();
  useEffect(() => {
    if (points.length < 2) return;
    map.fitBounds(points, { padding: [48, 48], maxZoom: 9 });
  }, [map, points]);
  return null;
}

export default function ShiftMap({ data, method, yearPoints }: ShiftMapProps) {
  const [progress, setProgress] = useState(0); // 0 = earlier period, 1 = recent period
  const [playing, setPlaying] = useState(false);
  const rafRef = useRef<number | null>(null);
  const startRef = useRef<number | null>(null);

  // The year slider's own, independent animation state -- deliberately
  // separate from progress/playing above. That control interpolates the
  // single green "blend" marker between the two real computed centroids
  // (a different, simpler thing); this one reveals real sighting data
  // cumulatively. Tying them together would wrongly imply the centroid
  // itself moves smoothly year by year, which isn't something this
  // pipeline actually computes -- only two period centroids exist.
  const [selectedYear, setSelectedYear] = useState(YEAR_MIN);
  const [playingYears, setPlayingYears] = useState(false);
  const yearRafRef = useRef<number | null>(null);
  const yearStartRef = useRef<number | null>(null);

  const earlier = data.earlier_period[method];
  const recent = data.recent_period[method];
  const shift = data.shift[method];
  const hasBoth =
    earlier.lat != null &&
    earlier.lon != null &&
    recent.lat != null &&
    recent.lon != null;

  // Memoized on the actual lat/lon VALUES (not a fresh array literal each
  // render) so their identity only changes when the species or method
  // changes -- otherwise FitBounds would re-fit the map on every single
  // animation frame while playing, which looks like the map "fighting" the
  // user's zoom/pan.
  const earlierPt = useMemo<Pt>(
    () => [earlier.lat as number, earlier.lon as number],
    [earlier.lat, earlier.lon],
  );
  const recentPt = useMemo<Pt>(
    () => [recent.lat as number, recent.lon as number],
    [recent.lat, recent.lon],
  );
  // The arc's control point and its sampled path -- same stability
  // reasoning as earlierPt/recentPt: only recomputed when the two real
  // centroids change, never per animation frame.
  const controlPt = useMemo<Pt>(() => arcControlPoint(earlierPt, recentPt), [earlierPt, recentPt]);
  const arcPath = useMemo<Pt[]>(
    () => sampleArc(earlierPt, controlPt, recentPt, 48),
    [earlierPt, controlPt, recentPt],
  );

  // Illustrative projection: continue this species' own observed shift
  // rate (real distance / the real ~20-year gap between period centers)
  // for PROJECTION_YEARS more years, along the same real bearing it's
  // already been moving. This is a simple linear extrapolation from two
  // points, not a species distribution model -- the UI says so (see the
  // caption below the map). null when there's no real distance to
  // extrapolate from.
  const projectedKm = useMemo(() => {
    if (shift.distance_km == null || shift.distance_km <= 0) return null;
    return (shift.distance_km / PERIOD_CENTER_GAP_YEARS) * PROJECTION_YEARS;
  }, [shift.distance_km]);
  const projectedPt = useMemo<Pt | null>(() => {
    if (projectedKm == null) return null;
    const bearing = bearingBetween(earlierPt, recentPt);
    return destinationPoint(recentPt, bearing, projectedKm);
  }, [earlierPt, recentPt, projectedKm]);

  // Bounds deliberately use the FULL eventual scatter extent (every year),
  // not just what's currently revealed -- otherwise the map would keep
  // re-fitting/zooming as the slider reveals more points, which is janky
  // during Play. This only depends on `yearPoints` (identity stable across
  // slider moves), never on `selectedYear`.
  const scatterBoundsPts = useMemo<Pt[]>(() => {
    if (!yearPoints) return [];
    return yearPoints.points.map((p): Pt => [p.lat, p.lon]);
  }, [yearPoints]);
  const bounds = useMemo(
    () =>
      projectedPt
        ? [earlierPt, recentPt, projectedPt, ...scatterBoundsPts]
        : [earlierPt, recentPt, ...scatterBoundsPts],
    [earlierPt, recentPt, projectedPt, scatterBoundsPts],
  );

  // Cumulative reveal: every point whose year has been reached by the
  // slider so far. Moving the slider forward naturally includes more
  // points (nothing already shown is ever removed by moving forward);
  // moving it back naturally excludes points past the new position. No
  // separate "history" bookkeeping needed -- it's a plain filter
  // recomputed from the current slider value each time.
  const visiblePoints = useMemo(() => {
    if (!yearPoints) return [];
    return yearPoints.points.filter((p) => p.year <= selectedYear);
  }, [yearPoints, selectedYear]);

  // No effect needed to reset progress/playing when the species or method
  // changes -- the parent gives this component a `key` keyed on both, so
  // React remounts it fresh (useState back to its initial value) instead.
  // The actual animation loop (centroid blend) -- eased, see
  // easeInOutCubic above.
  useEffect(() => {
    if (!playing) return;
    const tick = (now: number) => {
      if (startRef.current === null) startRef.current = now;
      const elapsed = now - startRef.current;
      const raw = Math.min(elapsed / ANIMATION_MS, 1);
      setProgress(easeInOutCubic(raw));
      if (raw < 1) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        setPlaying(false);
        startRef.current = null;
      }
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [playing]);

  // The year slider's own animation loop (sweeps 1995 -> 2025). Left
  // linear on purpose -- it's revealing one additional calendar year at a
  // time, not blending a position, so a constant pace matches what it's
  // actually showing.
  useEffect(() => {
    if (!playingYears) return;
    const tick = (now: number) => {
      if (yearStartRef.current === null) yearStartRef.current = now;
      const elapsed = now - yearStartRef.current;
      const t = Math.min(elapsed / YEAR_ANIMATION_MS, 1);
      setSelectedYear(Math.round(YEAR_MIN + (YEAR_MAX - YEAR_MIN) * t));
      if (t < 1) {
        yearRafRef.current = requestAnimationFrame(tick);
      } else {
        setPlayingYears(false);
        yearStartRef.current = null;
      }
    };
    yearRafRef.current = requestAnimationFrame(tick);
    return () => {
      if (yearRafRef.current) cancelAnimationFrame(yearRafRef.current);
    };
  }, [playingYears]);

  if (!hasBoth) {
    return (
      <div className="flex h-96 items-center justify-center rounded-lg border border-dashed border-zinc-300 bg-zinc-50 text-sm text-zinc-500 dark:border-zinc-700 dark:bg-zinc-900">
        Not enough location data for this species/method to plot on the map.
      </div>
    );
  }

  const currentPt = quadBezierPoint(earlierPt, controlPt, recentPt, progress);

  // A short fading trail of recent positions behind the moving blend
  // marker, sampled from the same arc -- a comet trail rather than extra
  // tracked state, so it works identically whether the dot got here by
  // auto-play or by manually dragging the scrub slider.
  const TRAIL_DELTAS = [0.03, 0.07, 0.11, 0.16, 0.22];
  const trail = TRAIL_DELTAS.filter((d) => progress - d > 0.001).map((d, i) => ({
    pt: quadBezierPoint(earlierPt, controlPt, recentPt, progress - d),
    opacity: 0.42 - i * 0.08,
    radius: 7 - i * 0.9,
  }));

  const handlePlay = () => {
    // always replay from the start, even if a previous play was paused partway
    startRef.current = null;
    setProgress(0);
    setPlaying(true);
  };

  const handlePlayYears = () => {
    yearStartRef.current = null;
    setSelectedYear(YEAR_MIN);
    setPlayingYears(true);
  };

  const inGap = selectedYear > EARLIER_END && selectedYear < RECENT_START;
  const traveledKm = shift.distance_km == null ? null : shift.distance_km * progress;

  return (
    <div className="flex flex-col gap-4">
      <div className="relative z-0 isolate h-96 w-full overflow-hidden rounded-lg border border-zinc-200 shadow-sm dark:border-zinc-700">
        <MapContainer
          center={earlierPt}
          zoom={6}
          scrollWheelZoom={false}
          style={{ height: "100%", width: "100%" }}
        >
          <TileLayer
            attribution="Tiles &copy; Esri &mdash; Esri, DeLorme, NAVTEQ"
            url="https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}"
            maxZoom={16}
          />
          <FitBounds points={bounds} />
          {visiblePoints.map((pt) => (
            <CircleMarker
              key={`${pt.year}-${pt.lat}-${pt.lon}`}
              center={[pt.lat, pt.lon]}
              radius={radiusForCount(pt.species_count)}
              pathOptions={{
                color: pt.year <= EARLIER_END ? COLOR_EARLIER : COLOR_RECENT,
                fillColor: pt.year <= EARLIER_END ? COLOR_EARLIER : COLOR_RECENT,
                fillOpacity: 0.28,
                weight: 0,
              }}
            >
              <Popup>
                {pt.year}: {pt.species_count} sighting
                {pt.species_count === 1 ? "" : "s"} in this ~1&deg; grid cell
              </Popup>
            </CircleMarker>
          ))}

          {/* The bowed flight-path arc, replacing a flat dashed straight
              line -- same two real endpoints, drawn as a gentle curve for
              legibility. */}
          <Polyline
            positions={arcPath}
            pathOptions={{ color: "#71717a", weight: 2, opacity: 0.8 }}
          />

          {/* Fading comet trail behind the moving blend marker. */}
          {trail.map((t, i) => (
            <CircleMarker
              key={`trail-${i}`}
              center={t.pt}
              radius={t.radius}
              pathOptions={{
                color: COLOR_BLEND,
                fillColor: COLOR_BLEND,
                fillOpacity: t.opacity,
                weight: 0,
              }}
            />
          ))}

          <Marker position={earlierPt} icon={pulseIcon(COLOR_EARLIER, 24)}>
            <Popup>
              Earlier period (1995–2005) centroid — the weighted center of
              all the gray cells, once fully revealed
            </Popup>
          </Marker>
          <Marker position={recentPt} icon={pulseIcon(COLOR_RECENT, 24)}>
            <Popup>
              Recent period (2015–2025) centroid — the weighted center of
              all the orange cells, once fully revealed
            </Popup>
          </Marker>
          <Marker position={currentPt} icon={cometIcon(COLOR_BLEND, 20)}>
            <Popup>
              Animated blend — follows a bowed path between the two real
              centroids for legibility, not a modeled migration path.
            </Popup>
          </Marker>

          {/* Illustrative ~{PROJECTION_YEARS}-year projection, dashed to
              read as distinct from the two real centroids above -- see
              projectedKm's comment for exactly how it's computed. */}
          {projectedPt && (
            <>
              <Polyline
                positions={[recentPt, projectedPt]}
                pathOptions={{
                  color: COLOR_PROJECTION,
                  weight: 2,
                  opacity: 0.75,
                  dashArray: "2 7",
                  lineCap: "round",
                }}
              />
              <Marker
                position={projectedPt}
                icon={projectionIcon(COLOR_PROJECTION, 22)}
              >
                <Popup>
                  Illustrative ~{RECENT_CENTER_YEAR + PROJECTION_YEARS}{" "}
                  projection — continues this species&rsquo; own observed
                  shift rate ({fmtKm(projectedKm)} km over the next{" "}
                  {PROJECTION_YEARS} years) in the same direction, matching
                  the 30-year horizon the regional warming projection
                  already uses. A straight-line extrapolation from two
                  points, not a species distribution model.
                </Popup>
              </Marker>
            </>
          )}
        </MapContainer>
      </div>

      <Tilt3D maxTilt={4} className="flex flex-col gap-2 rounded-lg border border-zinc-200 p-3 shadow-sm dark:border-zinc-700">
        <div className="flex items-center justify-between text-xs font-medium text-zinc-500">
          <span>Sightings by year</span>
          <span className="tabular-nums text-zinc-700 dark:text-zinc-300">
            {selectedYear}
            {inGap && " — no data in this gap"}
          </span>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handlePlayYears}
            disabled={playingYears}
            className="btn-3d flex items-center gap-1.5 rounded-md bg-zinc-900 px-3 py-1.5 text-sm font-medium text-white transition-colors hover:bg-zinc-700 disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
          >
            <PlayIcon spinning={playingYears} />
            {playingYears ? "Playing…" : "Play years"}
          </button>
          <input
            type="range"
            min={YEAR_MIN}
            max={YEAR_MAX}
            step={1}
            value={selectedYear}
            onChange={(e) => {
              setPlayingYears(false);
              setSelectedYear(Number(e.target.value));
            }}
            className="flex-1"
            aria-label="Reveal sightings up through this year"
          />
        </div>
        <p className="text-xs text-zinc-500 dark:text-zinc-500">
          Each dot is a real ~1&deg; grid cell with sightings that year
          (bigger dot = more sightings). Dragging forward reveals more;
          dragging back hides whatever was only revealed by moving past
          that year — sightings don&rsquo;t disappear from the record, this
          just shows what&rsquo;s been uncovered so far. The 2006–2014 gap
          is real: the study only sampled 1995–2005 and 2015–2025.
        </p>
      </Tilt3D>

      <Tilt3D maxTilt={4} className="flex flex-col gap-2 rounded-lg border border-zinc-200 p-3 shadow-sm dark:border-zinc-700">
        <div className="flex items-center justify-between text-xs font-medium text-zinc-500">
          <span>Shift blend</span>
          <span className="tabular-nums text-zinc-700 dark:text-zinc-300">
            {fmtKm(traveledKm)} km{shift.direction ? ` ${shift.direction}` : ""}
            {" "}traveled of {fmtKm(shift.distance_km)} km total
          </span>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handlePlay}
            disabled={playing}
            className="btn-3d flex items-center gap-1.5 rounded-md bg-zinc-900 px-3 py-1.5 text-sm font-medium text-white transition-colors hover:bg-zinc-700 disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
          >
            <PlayIcon spinning={playing} />
            {playing ? "Playing…" : "Play shift"}
          </button>
          <input
            type="range"
            min={0}
            max={100}
            value={Math.round(progress * 100)}
            onChange={(e) => {
              setPlaying(false);
              setProgress(Number(e.target.value) / 100);
            }}
            className="flex-1"
            aria-label="Scrub between earlier and recent period"
          />
          <div className="flex gap-3 text-xs text-zinc-600 dark:text-zinc-400">
            <span className="flex items-center gap-1">
              <span className="inline-block h-2.5 w-2.5 animate-pulse rounded-full bg-slate-600" />
              Earlier
            </span>
            <span className="flex items-center gap-1">
              <span className="inline-block h-2.5 w-2.5 animate-pulse rounded-full bg-orange-600" />
              Recent
            </span>
            <span className="flex items-center gap-1">
              <span className="inline-block h-2.5 w-2.5 animate-pulse rounded-full bg-green-600" />
              Blend
            </span>
          </div>
        </div>
        <p className="text-xs text-zinc-500 dark:text-zinc-500">
          The green marker eases along a bowed path between the two real
          centroid points for visual clarity — it isn&rsquo;t a modeled
          migration path. The curve and the live distance above both
          derive from the same two real computed points.
        </p>
      </Tilt3D>

      {projectedPt && (
        <Tilt3D
          maxTilt={4}
          className="flex flex-col gap-2 rounded-lg border-y border-r border-l-4 border-zinc-200 p-3 shadow-sm dark:border-y-zinc-700 dark:border-r-zinc-700"
          style={{ borderLeftColor: COLOR_PROJECTION }}
        >
          <div className="flex items-center justify-between text-xs font-medium text-zinc-500">
            <span className="flex items-center gap-1.5">
              <span
                className="inline-block h-2.5 w-2.5 rounded-full border-[1.5px] border-dashed"
                style={{ borderColor: COLOR_PROJECTION }}
              />
              ~{RECENT_CENTER_YEAR + PROJECTION_YEARS} projection
              <span className="rounded-full bg-zinc-100 px-1.5 py-0.5 text-[10px] font-normal normal-case tracking-normal text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400">
                illustrative
              </span>
            </span>
            <span className="tabular-nums text-zinc-700 dark:text-zinc-300">
              +{fmtKm(projectedKm)} km{shift.direction ? ` ${shift.direction}` : ""}
            </span>
          </div>
          <p className="text-xs text-zinc-500 dark:text-zinc-500">
            If this species&rsquo; own observed shift rate continues for
            another {PROJECTION_YEARS} years — the same horizon the
            projected regional warming above uses — a straight-line
            extrapolation puts its range centroid roughly this much further
            in the same direction. This is arithmetic on two real points,
            not a climate or species-distribution model: it assumes a
            constant rate, which real range shifts rarely are.
          </p>
        </Tilt3D>
      )}
    </div>
  );
}

function PlayIcon({ spinning }: { spinning: boolean }) {
  if (spinning) {
    return (
      <span className="flex h-3 w-3 items-center justify-center">
        <span className="h-2 w-2 animate-ping rounded-full bg-current opacity-75" />
      </span>
    );
  }
  return (
    <svg viewBox="0 0 16 16" className="h-3 w-3 fill-current">
      <path d="M3 1.5v13l11-6.5-11-6.5z" />
    </svg>
  );
}
