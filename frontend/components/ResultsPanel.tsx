"use client";

import { useEffect, useRef, useState } from "react";
import type { SpeciesRangeShift } from "@/lib/api";
import type { Method } from "./ShiftMap";
import Tilt3D from "./Tilt3D";

function fmt(value: number | null, digits = 1, unit = "") {
  if (value == null) return "—";
  return `${value.toFixed(digits)}${unit}`;
}

// Animates a number counting up to its target on every change (new
// species, new method) instead of just appearing -- eased so it settles
// rather than stopping abruptly. Resolves to the real target value as
// soon as the animation finishes, so nothing ever gets stuck mid-count.
function useCountUp(target: number | null, duration = 900) {
  const [value, setValue] = useState<number | null>(target);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    // Nothing to animate -- the hook's return below falls back to null
    // directly, so there is no setState to make here synchronously.
    if (target == null) return;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - t, 3); // ease-out cubic
      setValue(target * eased);
      if (t < 1) rafRef.current = requestAnimationFrame(tick);
      else setValue(target);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [target, duration]);

  return target == null ? null : value;
}

function CompassIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={1.5}>
      <circle cx="12" cy="12" r="9" />
      <path d="M15.3 8.7l-2 5.1-5.1 2 2-5.1 5.1-2z" fill="currentColor" stroke="none" />
    </svg>
  );
}

function ThermoIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round">
      <path d="M12 14.5V4.5a1.5 1.5 0 10-3 0v10a4 4 0 103 0z" />
    </svg>
  );
}

function InfoIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={1.5}>
      <circle cx="12" cy="12" r="9" />
      <line x1="12" y1="11" x2="12" y2="16" />
      <circle cx="12" cy="7.5" r="0.75" fill="currentColor" stroke="none" />
    </svg>
  );
}

// A small illustrative gauge showing where the earlier/recent mean
// temperatures sit relative to each other -- cool-to-warm gradient is
// fixed and decorative, not a shared scale across species. It's meant to
// make "the region got warmer" legible at a glance, not to be a precise
// chart.
function WarmingGauge({
  earlierC,
  recentC,
}: {
  earlierC: number | null;
  recentC: number | null;
}) {
  if (earlierC == null || recentC == null) return null;
  const lo = Math.min(earlierC, recentC) - 0.5;
  const hi = Math.max(earlierC, recentC) + 0.5;
  const pct = (v: number) => ((v - lo) / (hi - lo)) * 100;
  return (
    <div className="relative mt-4 h-3 w-full">
      <div className="absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-gradient-to-r from-sky-400 via-amber-300 to-red-500 opacity-70" />
      <div
        className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-sky-600 shadow dark:border-zinc-900"
        style={{ left: `${pct(earlierC)}%` }}
        title={`Earlier: ${earlierC.toFixed(1)}°C`}
      />
      <div
        className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-red-600 shadow dark:border-zinc-900"
        style={{ left: `${pct(recentC)}%` }}
        title={`Recent: ${recentC.toFixed(1)}°C`}
      />
    </div>
  );
}

interface ResultsPanelProps {
  data: SpeciesRangeShift;
  method: Method;
}

// Shared card chrome, applied on top of Tilt3D's own tilt/shadow
// handling -- deliberately no hover:translate/hover:shadow utilities
// here, since those would fight with Tilt3D's own `transform` and
// `box-shadow` rules on the same element rather than combining with them.
const CARD_CLASS =
  "rounded-lg border-y border-r border-zinc-200 p-4 dark:border-y-zinc-700 dark:border-r-zinc-700";

export default function ResultsPanel({ data, method }: ResultsPanelProps) {
  const shift = data.shift[method];
  const warming = data.regional_warming;

  const animatedDistance = useCountUp(shift.distance_km);
  const animatedDelta = useCountUp(warming.temp_delta_c);

  return (
    // @sm (container query, not viewport sm:) -- this grid sits inside a
    // fixed-width sidebar on large screens, so its 2-column breakpoint
    // needs to respond to its own rendered width, not the viewport's. See
    // the @container note where this component is used in app/page.tsx.
    <div className="grid gap-4 @sm:grid-cols-2">
      <Tilt3D className={`${CARD_CLASS} border-l-4 border-l-green-600`}>
        <h3 className="mb-2 flex items-center gap-1.5 text-sm font-semibold uppercase tracking-wide text-zinc-500">
          <span className="text-green-600 dark:text-green-500">
            <CompassIcon />
          </span>
          Range shift ({method === "naive" ? "naive" : "effort-weighted"})
        </h3>
        <p className="tilt-pop text-2xl font-semibold tabular-nums text-zinc-900 dark:text-zinc-50">
          {fmt(animatedDistance, 1, " km")}
        </p>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          {shift.direction ?? "No clear direction"}
        </p>
      </Tilt3D>

      <Tilt3D className={`${CARD_CLASS} border-l-4 border-l-orange-600`}>
        <h3 className="mb-2 flex items-center gap-1.5 text-sm font-semibold uppercase tracking-wide text-zinc-500">
          <span className="text-orange-600 dark:text-orange-500">
            <ThermoIcon />
          </span>
          Regional warming
        </h3>
        <p className="tilt-pop text-2xl font-semibold tabular-nums text-zinc-900 dark:text-zinc-50">
          {fmt(animatedDelta, 2, "°C")}
        </p>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          {fmt(warming.earlier_mean_temp_c, 1, "°C")} →{" "}
          {fmt(warming.recent_mean_temp_c, 1, "°C")} ·{" "}
          {fmt(warming.warming_slope_c_per_year, 3, "°C/yr")}
        </p>
        <WarmingGauge
          earlierC={warming.earlier_mean_temp_c}
          recentC={warming.recent_mean_temp_c}
        />
      </Tilt3D>

      <div className="@sm:col-span-2">
        <Tilt3D className={`${CARD_CLASS} border-l-4 border-l-zinc-400 dark:border-l-zinc-600`} maxTilt={4}>
          <h3 className="mb-2 flex items-center gap-1.5 text-sm font-semibold uppercase tracking-wide text-zinc-500">
            <InfoIcon />
            Context
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Projected warming over 30 years:{" "}
            {fmt(warming.projected_warming_over_30yr_c, 2, "°C")} · Year–temperature
            correlation: {fmt(warming.year_temp_correlation, 2)}
          </p>
          <p className="mt-2 text-xs text-zinc-500">
            Showing warming next to movement isn&rsquo;t the same as proving
            one caused the other.
          </p>
        </Tilt3D>
      </div>
    </div>
  );
}
