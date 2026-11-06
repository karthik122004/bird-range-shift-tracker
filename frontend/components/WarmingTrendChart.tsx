"use client";

import { useEffect, useMemo, useState } from "react";
import Tilt3D from "./Tilt3D";
import type { AnnualTempPoint } from "@/lib/api";
import { ApiError, getAnnualTemp } from "@/lib/api";

// Real year-by-year regional temperature, with an honest OLS trend line
// fitted on top -- the row-level companion to the two-period summary
// already shown elsewhere (earlier_mean_temp_c / recent_mean_temp_c).
// Region-wide, not species-specific, so this fetches its own data once on
// mount instead of taking it as a prop from the species-detail fetch.
//
// Chart geometry is a fixed SVG viewBox scaled responsively by the
// wrapping <svg>'s width: 100% -- no charting library, same approach as
// SpeciesComparison's hand-rolled bar chart. Per the house dataviz skill:
// solid 2px line + an 8px end-dot (r=4, 2px surface ring) for the
// *measured* series; a dashed, muted-ink line for the *fitted* trend --
// echoing this app's existing solid-measured / dashed-derived visual
// language from the map's real centroids vs. illustrative 2050
// projection marker (ShiftMap.tsx). Direct end-labels, no legend box,
// since two series read fine as color + line-style at this count
// (dataviz skill's series-count ladder: 1-3 series, direct-label).
const WIDTH = 760;
const HEIGHT = 300;
const PAD_LEFT = 44;
const PAD_RIGHT = 120;
const PAD_TOP = 20;
const PAD_BOTTOM = 32;
const PLOT_W = WIDTH - PAD_LEFT - PAD_RIGHT;
const PLOT_H = HEIGHT - PAD_TOP - PAD_BOTTOM;

const MUTED = "#898781"; // fitted-trend line + axis ink -- same in both modes

// "Nice" axis step (1/2/5 x 10^n) for a target tick count, same idea the
// dataviz skill calls for under "Y-axis ticks: round to clean numbers."
function niceStep(range: number, targetTicks = 5): number {
  if (range <= 0) return 1;
  const raw = range / targetTicks;
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const norm = raw / mag;
  const step = norm < 1.5 ? 1 : norm < 3 ? 2 : norm < 7 ? 5 : 10;
  return step * mag;
}

// Ordinary least-squares slope + Pearson r, computed client-side from the
// same (year, mean_annual_temp_c) pairs the chart already has -- the
// identical formula the dbt model applies server-side (regr_slope/corr),
// just run here too so the caption doesn't need a second endpoint.
function linearFit(points: { x: number; y: number }[]) {
  const n = points.length;
  if (n < 2) return { slope: 0, r: 0 };
  const meanX = points.reduce((s, p) => s + p.x, 0) / n;
  const meanY = points.reduce((s, p) => s + p.y, 0) / n;
  let num = 0;
  let denX = 0;
  let denY = 0;
  for (const p of points) {
    const dx = p.x - meanX;
    const dy = p.y - meanY;
    num += dx * dy;
    denX += dx * dx;
    denY += dy * dy;
  }
  const slope = denX === 0 ? 0 : num / denX;
  const r = denX === 0 || denY === 0 ? 0 : num / Math.sqrt(denX * denY);
  return { slope, r };
}

export default function WarmingTrendChart() {
  const [points, setPoints] = useState<AnnualTempPoint[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    getAnnualTemp()
      .then((series) => {
        if (!cancelled) setPoints(series.points);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(
            err instanceof ApiError
              ? err.message
              : "Couldn't load the regional temperature series.",
          );
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const geometry = useMemo(() => {
    if (!points || points.length === 0) return null;

    const years = points.map((p) => p.year);
    const minYear = Math.min(...years);
    const maxYear = Math.max(...years);

    const temps = points.flatMap((p) => [p.mean_annual_temp_c, p.fitted_temp_c]);
    const rawMin = Math.min(...temps);
    const rawMax = Math.max(...temps);
    const tempStep = niceStep(rawMax - rawMin || 1, 4);
    const yMin = Math.floor(rawMin / tempStep) * tempStep - tempStep * 0.3;
    const yMax = Math.ceil(rawMax / tempStep) * tempStep + tempStep * 0.3;

    const xScale = (year: number) =>
      maxYear === minYear
        ? PAD_LEFT
        : PAD_LEFT + ((year - minYear) / (maxYear - minYear)) * PLOT_W;
    const yScale = (temp: number) =>
      PAD_TOP + (1 - (temp - yMin) / (yMax - yMin)) * PLOT_H;

    const measuredPath = points
      .map((p, i) => `${i === 0 ? "M" : "L"}${xScale(p.year).toFixed(2)},${yScale(p.mean_annual_temp_c).toFixed(2)}`)
      .join(" ");
    const fittedPath = points
      .map((p, i) => `${i === 0 ? "M" : "L"}${xScale(p.year).toFixed(2)},${yScale(p.fitted_temp_c).toFixed(2)}`)
      .join(" ");

    // Shaded bands over the two periods the rest of the app already
    // compares (earlier/recent) -- data-driven from each row's own
    // `period` field rather than hardcoded year cutoffs, so the chart
    // never disagrees with the backend about where those periods fall.
    // The gap between them is left unshaded on purpose.
    const bands: { period: "earlier" | "recent"; x1: number; x2: number }[] = [];
    for (const period of ["earlier", "recent"] as const) {
      const yearsInPeriod = points.filter((p) => p.period === period).map((p) => p.year);
      if (yearsInPeriod.length === 0) continue;
      bands.push({
        period,
        x1: xScale(Math.min(...yearsInPeriod)),
        x2: xScale(Math.max(...yearsInPeriod)),
      });
    }

    const yTicks: number[] = [];
    for (let t = Math.ceil(yMin / tempStep) * tempStep; t <= yMax; t += tempStep) {
      yTicks.push(Math.round(t * 100) / 100);
    }

    const xTickStep = (maxYear - minYear) >= 20 ? 5 : (maxYear - minYear) >= 8 ? 2 : 1;
    const xTicks: number[] = [];
    for (let y = Math.ceil(minYear / xTickStep) * xTickStep; y <= maxYear; y += xTickStep) {
      xTicks.push(y);
    }
    if (xTicks[xTicks.length - 1] !== maxYear) xTicks.push(maxYear);

    const last = points[points.length - 1];
    const { slope, r } = linearFit(points.map((p) => ({ x: p.year, y: p.mean_annual_temp_c })));

    return {
      minYear,
      maxYear,
      xScale,
      yScale,
      measuredPath,
      fittedPath,
      bands,
      yTicks,
      xTicks,
      last,
      slope,
      r,
    };
  }, [points]);

  return (
    <Tilt3D
      className="rounded-lg border border-zinc-200 p-4 dark:border-zinc-700"
      maxTilt={3}
    >
      <h3 className="mb-1 text-sm font-semibold uppercase tracking-wide text-zinc-500">
        Regional warming trend
      </h3>
      <p className="mb-3 text-xs text-zinc-500">
        Mean annual temperature across the region, year by year, with a
        fitted linear trend.
      </p>

      {error && (
        <p className="py-6 text-center text-sm text-red-600 dark:text-red-400">
          {error}
        </p>
      )}

      {!error && !points && (
        <p className="py-6 text-center text-sm text-zinc-500">Loading…</p>
      )}

      {!error && points && geometry && (
        <>
          <svg
            viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
            className="w-full"
            role="img"
            aria-label={`Regional mean annual temperature from ${geometry.minYear} to ${geometry.maxYear}, trending upward at about ${geometry.slope.toFixed(3)} degrees Celsius per year.`}
          >
            {/* Period bands, same earlier/recent hues used on the map. */}
            {geometry.bands.map((b) => (
              <rect
                key={b.period}
                x={Math.min(b.x1, b.x2)}
                y={PAD_TOP}
                width={Math.max(2, Math.abs(b.x2 - b.x1))}
                height={PLOT_H}
                style={{
                  fill: `color-mix(in srgb, var(--accent-${b.period}) 10%, transparent)`,
                }}
              />
            ))}

            {/* Gridlines -- hairline, solid, recessive; drawn before the
                data per "direct labels before gridlines". */}
            {geometry.yTicks.map((t) => (
              <g key={t}>
                <line
                  x1={PAD_LEFT}
                  x2={WIDTH - PAD_RIGHT}
                  y1={geometry.yScale(t)}
                  y2={geometry.yScale(t)}
                  stroke="var(--chart-grid)"
                  strokeWidth={1}
                />
                <text
                  x={PAD_LEFT - 8}
                  y={geometry.yScale(t)}
                  textAnchor="end"
                  dominantBaseline="middle"
                  className="fill-zinc-500 text-[10px]"
                >
                  {t.toFixed(1)}°
                </text>
              </g>
            ))}

            {/* X-axis year ticks */}
            {geometry.xTicks.map((y) => (
              <text
                key={y}
                x={geometry.xScale(y)}
                y={HEIGHT - PAD_BOTTOM + 16}
                textAnchor="middle"
                className="fill-zinc-500 text-[10px]"
              >
                {y}
              </text>
            ))}

            {/* Fitted trend -- dashed, muted ink: derived/extrapolated,
                same visual language as the map's dashed 2050 projection
                marker (solid = measured, dashed = modeled). */}
            <path
              d={geometry.fittedPath}
              fill="none"
              stroke={MUTED}
              strokeWidth={2}
              strokeDasharray="6 5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Measured series -- solid, the chart's one accent color. */}
            <path
              d={geometry.measuredPath}
              fill="none"
              stroke="var(--trend-accent)"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* End marker: 8px dot (r=4) with a 2px surface-color ring,
                per the mark spec, so it stays legible crossing the
                trend line. */}
            <circle
              cx={geometry.xScale(geometry.last.year)}
              cy={geometry.yScale(geometry.last.mean_annual_temp_c)}
              r={6}
              className="fill-[var(--background)]"
            />
            <circle
              cx={geometry.xScale(geometry.last.year)}
              cy={geometry.yScale(geometry.last.mean_annual_temp_c)}
              r={4}
              fill="var(--trend-accent)"
            />

            {/* Direct end-labels -- identity + value at the line ends,
                no legend box needed at two series. */}
            <g>
              <circle
                cx={WIDTH - PAD_RIGHT + 10}
                cy={geometry.yScale(geometry.last.mean_annual_temp_c) - 7}
                r={4}
                fill="var(--trend-accent)"
              />
              <text
                x={WIDTH - PAD_RIGHT + 18}
                y={geometry.yScale(geometry.last.mean_annual_temp_c) - 7}
                dominantBaseline="middle"
                className="fill-zinc-700 text-[11px] font-medium dark:fill-zinc-300"
              >
                {geometry.last.mean_annual_temp_c.toFixed(1)}°C measured
              </text>
              <line
                x1={WIDTH - PAD_RIGHT + 2}
                x2={WIDTH - PAD_RIGHT + 14}
                y1={geometry.yScale(geometry.last.mean_annual_temp_c) + 11}
                y2={geometry.yScale(geometry.last.mean_annual_temp_c) + 11}
                stroke={MUTED}
                strokeWidth={2}
                strokeDasharray="4 3"
                strokeLinecap="round"
              />
              <text
                x={WIDTH - PAD_RIGHT + 18}
                y={geometry.yScale(geometry.last.mean_annual_temp_c) + 11}
                dominantBaseline="middle"
                className="fill-zinc-500 text-[11px]"
              >
                trend fit
              </text>
            </g>
          </svg>

          <p className="mt-2 text-xs text-zinc-500">
            Fitted warming slope: {geometry.slope >= 0 ? "+" : ""}
            {geometry.slope.toFixed(3)}°C/year (r = {geometry.r.toFixed(2)})
            across {geometry.minYear}–{geometry.maxYear}. A real correlation,
            not a guarantee -- see the caveat in &ldquo;Why this project
            matters&rdquo; above.
          </p>
        </>
      )}
    </Tilt3D>
  );
}
