"use client";

import { useCallback, useEffect, useState } from "react";
import type { Method } from "./ShiftMap";
import type { SpeciesListItem, SpeciesRangeShift } from "@/lib/api";
import { ApiError, getSpeciesDetail } from "@/lib/api";
import Tilt3D from "./Tilt3D";

interface SpeciesComparisonProps {
  speciesList: SpeciesListItem[];
  method: Method;
}

interface Row {
  slug: string;
  commonName: string;
  distanceKm: number;
  direction: string | null;
}

// Horizontal bar chart comparing range-shift distance across any set of
// species the user toggles on, for whatever method (naive/effort-weighted)
// the rest of the page has selected. A single-hue, single-series chart (no
// legend needed -- each bar already carries its own direct text label),
// following the house dataviz skill's mark spec: bars capped at 24px
// thick, 4px rounded data-end, square at the baseline, a surface gap
// between bars, value at the tip. Deliberately a different accent color
// from the map's earlier/recent/blend palette (see globals.css) since
// this chart isn't part of that encoding.
export default function SpeciesComparison({
  speciesList,
  method,
}: SpeciesComparisonProps) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [cache, setCache] = useState<Record<string, SpeciesRangeShift>>({});
  const [loadingSlugs, setLoadingSlugs] = useState<Set<string>>(new Set());
  const [errorSlugs, setErrorSlugs] = useState<Record<string, string>>({});

  const toggle = useCallback((slug: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(slug)) next.delete(slug);
      else next.add(slug);
      return next;
    });
  }, []);

  // Fetch full detail for any newly-selected species not already cached.
  // Cached indefinitely for the component's lifetime -- shift numbers
  // don't change within a session, so there's no reason to re-fetch a
  // species just because it was toggled off and back on.
  useEffect(() => {
    const toFetch = [...selected].filter(
      (slug) => !cache[slug] && !loadingSlugs.has(slug) && !errorSlugs[slug],
    );
    if (toFetch.length === 0) return;
    // Same data-fetching-effect pattern as page.tsx's detail-fetch effect:
    // this effect's job IS to kick off fetches and track their loading
    // state as they resolve.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLoadingSlugs((prev) => new Set([...prev, ...toFetch]));
    toFetch.forEach((slug) => {
      getSpeciesDetail(slug)
        .then((data) => {
          setCache((prev) => ({ ...prev, [slug]: data }));
        })
        .catch((err: unknown) => {
          setErrorSlugs((prev) => ({
            ...prev,
            [slug]:
              err instanceof ApiError ? err.message : "Couldn't load this species.",
          }));
        })
        .finally(() => {
          setLoadingSlugs((prev) => {
            const next = new Set(prev);
            next.delete(slug);
            return next;
          });
        });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- cache/loadingSlugs/errorSlugs are read, not meant to retrigger this effect on their own updates
  }, [selected]);

  const rows: Row[] = [...selected]
    .map((slug) => {
      const detail = cache[slug];
      if (!detail) return null;
      const shift = detail.shift[method];
      if (shift.distance_km == null) return null;
      return {
        slug,
        commonName: detail.common_name,
        distanceKm: shift.distance_km,
        direction: shift.direction,
      };
    })
    .filter((r): r is Row => r !== null)
    .sort((a, b) => b.distanceKm - a.distanceKm);

  const maxDistance = Math.max(1, ...rows.map((r) => r.distanceKm));
  const anyLoading = [...selected].some((slug) => loadingSlugs.has(slug));
  const anyError = [...selected].some((slug) => errorSlugs[slug]);

  return (
    <Tilt3D
      className="rounded-lg border border-zinc-200 p-4 dark:border-zinc-700"
      maxTilt={3}
    >
      <h3 className="mb-1 text-sm font-semibold uppercase tracking-wide text-zinc-500">
        Compare species
      </h3>
      <p className="mb-3 text-xs text-zinc-500">
        Pick species to compare their{" "}
        {method === "naive" ? "naive" : "effort-weighted"} range-shift
        distance, side by side.
      </p>

      <div className="mb-4 flex flex-wrap gap-2">
        {speciesList.map((s) => {
          const isOn = selected.has(s.slug);
          return (
            <button
              key={s.slug}
              type="button"
              onClick={() => toggle(s.slug)}
              aria-pressed={isOn}
              className={`btn-3d rounded-full border px-3 py-1 text-xs font-medium transition-colors duration-150 ${
                isOn
                  ? "border-[var(--compare-accent)] bg-[var(--compare-accent)] text-white"
                  : "border-zinc-300 text-zinc-700 hover:border-zinc-400 dark:border-zinc-700 dark:text-zinc-300 dark:hover:border-zinc-500"
              }`}
            >
              {s.common_name}
            </button>
          );
        })}
      </div>

      {selected.size === 0 && (
        <p className="py-6 text-center text-sm text-zinc-500">
          Select species above to compare their movement.
        </p>
      )}

      {rows.length > 0 && (
        <div className="flex flex-col gap-[2px]">
          {rows.map((r) => {
            const widthPct = (r.distanceKm / maxDistance) * 100;
            return (
              <div key={r.slug} className="flex items-center gap-2">
                <div
                  className="w-32 shrink-0 truncate text-right text-xs text-zinc-600 dark:text-zinc-400"
                  title={r.commonName}
                >
                  {r.commonName}
                </div>
                <div className="h-6 flex-1">
                  <div
                    className="h-6 rounded-r-[4px] bg-[var(--compare-accent)] transition-[width] duration-500 ease-out"
                    style={{ width: `${widthPct}%` }}
                    title={`${r.commonName}: ${r.distanceKm.toFixed(1)} km${r.direction ? `, ${r.direction}` : ""}`}
                  />
                </div>
                <div className="w-24 shrink-0 text-xs tabular-nums text-zinc-600 dark:text-zinc-400">
                  {r.distanceKm.toFixed(1)} km{r.direction ? ` ${r.direction}` : ""}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {anyLoading && <p className="mt-3 text-xs text-zinc-500">Loading…</p>}
      {anyError && (
        <p className="mt-3 text-xs text-red-600 dark:text-red-400">
          Some selected species couldn&rsquo;t be loaded.
        </p>
      )}
    </Tilt3D>
  );
}
