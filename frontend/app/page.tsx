"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import SpeciesSelector from "@/components/SpeciesSelector";
import ResultsPanel from "@/components/ResultsPanel";
import SpeciesFactCard from "@/components/SpeciesFactCard";
import AboutSection from "@/components/AboutSection";
import SpeciesComparison from "@/components/SpeciesComparison";
import WarmingTrendChart from "@/components/WarmingTrendChart";
import type { Method } from "@/components/ShiftMap";
import {
  ApiError,
  getSpeciesDetail,
  getSpeciesGridPointsByYear,
  getSpeciesList,
  type SpeciesGridPointsByYear,
  type SpeciesListItem,
  type SpeciesRangeShift,
} from "@/lib/api";

// Leaflet touches `window` at module load time, which breaks server-side
// rendering -- load it client-only.
const ShiftMap = dynamic(() => import("@/components/ShiftMap"), {
  ssr: false,
  loading: () => (
    <div className="flex h-96 items-center justify-center rounded-lg border border-zinc-200 text-sm text-zinc-500 dark:border-zinc-700">
      Loading map…
    </div>
  ),
});

export default function Home() {
  const [speciesList, setSpeciesList] = useState<SpeciesListItem[] | null>(
    null,
  );
  const [listError, setListError] = useState<string | null>(null);

  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);
  const [detail, setDetail] = useState<SpeciesRangeShift | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);

  const [method, setMethod] = useState<Method>("effort_weighted");

  // Supplementary scatter data (real sighting-density grid cells, one
  // entry per individual year, for the map's year slider). Kept
  // deliberately separate from the detail/loading/error state above --
  // this is decoration for the map, not core content, so a failure here
  // shouldn't block the results panel from showing. Doesn't depend on
  // `method`: a cell's raw sighting count is the same regardless of which
  // centroid-weighting method is selected.
  const [yearPoints, setYearPoints] = useState<SpeciesGridPointsByYear | null>(
    null,
  );

  useEffect(() => {
    getSpeciesList()
      .then((list) => {
        setSpeciesList(list);
        if (list.length > 0) setSelectedSlug(list[0].slug);
      })
      .catch((err: unknown) => {
        setListError(
          err instanceof ApiError ? err.message : "Couldn't load the species list.",
        );
      });
  }, []);

  useEffect(() => {
    if (!selectedSlug) return;
    let cancelled = false;
    // This effect's job IS to kick off a fetch and track its loading/error
    // state as it resolves -- the standard data-fetching-effect pattern.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDetailLoading(true);
    setDetailError(null);
    getSpeciesDetail(selectedSlug)
      .then((data) => {
        if (!cancelled) setDetail(data);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setDetail(null);
          setDetailError(
            err instanceof ApiError
              ? err.message
              : "Couldn't load data for this species.",
          );
        }
      })
      .finally(() => {
        if (!cancelled) setDetailLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedSlug]);

  useEffect(() => {
    if (!selectedSlug) return;
    let cancelled = false;
    // Same data-fetching-effect pattern as the detail effect above.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setYearPoints(null);
    getSpeciesGridPointsByYear(selectedSlug)
      .then((points) => {
        if (!cancelled) setYearPoints(points);
      })
      .catch(() => {
        // Non-critical: the map still works with just the two centroids,
        // so silently fall back to no scatter layer rather than surface a
        // second error banner for supplementary data.
        if (!cancelled) setYearPoints(null);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedSlug]);

  return (
    <div className="app-backdrop relative flex flex-1 flex-col overflow-hidden">
      <div
        className="floating-shape -z-10 h-40 w-40"
        style={{ top: "8%", left: "4%", background: "var(--accent-recent)", animationDelay: "0s" }}
        aria-hidden
      />
      <div
        className="floating-shape -z-10 h-56 w-56"
        style={{ top: "38%", right: "2%", background: "var(--accent-blend)", animationDelay: "-5s" }}
        aria-hidden
      />
      <div
        className="floating-shape -z-10 h-32 w-32"
        style={{ bottom: "6%", left: "20%", background: "var(--accent-earlier)", animationDelay: "-10s" }}
        aria-hidden
      />
      <main className="relative z-10 mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 px-6 py-10">
        {/* Narrative/text content stays at a readable line length even
            though `main` itself is now wide enough for a sidebar layout --
            widening these to the full 7xl would make the About prose
            uncomfortably long per line. Left-aligned (no mx-auto) so its
            left edge still lines up with the full-width sections below. */}
        <div className="flex max-w-3xl flex-col gap-6">
          <header
            className="fade-in-up"
            style={{ "--fade-delay": "0ms" } as React.CSSProperties}
          >
            <h1 className="heading-3d text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
              Bird Range-Shift Tracker
            </h1>
            <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
              How six upper-Midwest bird species&rsquo; ranges have shifted
              between 1995–2005 and 2015–2025, alongside the region&rsquo;s
              warming trend.
            </p>
          </header>

          <div
            className="fade-in-up"
            style={{ "--fade-delay": "40ms" } as React.CSSProperties}
          >
            <AboutSection />
          </div>
        </div>

        {listError && (
          <div className="rounded-md border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-800 dark:bg-red-950 dark:text-red-200">
            {listError} Make sure the FastAPI server is running on port 8000.
          </div>
        )}

        {speciesList && (
          <div
            className="fade-in-up relative z-20 flex flex-wrap items-end gap-4"
            style={{ "--fade-delay": "80ms" } as React.CSSProperties}
          >
            <SpeciesSelector
              species={speciesList}
              selectedSlug={selectedSlug}
              onSelect={setSelectedSlug}
            />

            <fieldset className="flex items-center gap-2">
              <legend className="mb-1 block w-full text-sm font-medium text-zinc-700 dark:text-zinc-300">
                Method
              </legend>
              {(["naive", "effort_weighted"] as Method[]).map((m) => (
                <label
                  key={m}
                  className={`cursor-pointer rounded-full border px-3 py-1 text-sm shadow-[0_3px_0_0_rgba(0,0,0,0.18)] transition-all duration-200 active:translate-y-[2px] active:shadow-[0_1px_0_0_rgba(0,0,0,0.18)] ${
                    method === m
                      ? "scale-[1.03] border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900"
                      : "border-zinc-300 text-zinc-700 hover:border-zinc-400 dark:border-zinc-700 dark:text-zinc-300 dark:hover:border-zinc-500"
                  }`}
                >
                  <input
                    type="radio"
                    name="method"
                    value={m}
                    checked={method === m}
                    onChange={() => setMethod(m)}
                    className="sr-only"
                  />
                  {m === "naive" ? "Naive" : "Effort-weighted"}
                </label>
              ))}
            </fieldset>
          </div>
        )}

        {!speciesList && !listError && (
          <p className="text-sm text-zinc-500">Loading species…</p>
        )}

        {detailLoading && (
          <p className="text-sm text-zinc-500">Loading species data…</p>
        )}

        {detailError && (
          <div className="rounded-md border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-800 dark:bg-red-950 dark:text-red-200">
            {detailError}
          </div>
        )}

        {detail && !detailLoading && !detailError && (
          // Keyed on slug+method so the whole block (map + results) remounts
          // and replays its entrance animation every time the species or
          // method changes, instead of just silently swapping numbers in
          // place.
          <div
            key={`${detail.slug}-${method}-panel`}
            // Two-column dashboard on large screens: the fact card + map
            // (the visual/narrative half) on the left, the stat tiles
            // pinned in a sidebar on the right -- instead of stacking
            // everything into one narrow centered column. lg:items-start
            // keeps each column's own height instead of grid's default
            // stretch-to-match-tallest. Single stacked column below `lg`.
            className="fade-in-up relative z-0 grid gap-6 lg:grid-cols-[1fr_360px] lg:items-start"
          >
            {/* min-w-0: without it, a grid item defaults to min-width:auto
                and expands past its grid track to fit its widest
                descendant's intrinsic content width (the map/slider rows
                here) instead of shrinking to the column -- the classic
                CSS Grid/Flexbox overflow trap. */}
            <div className="flex min-w-0 flex-col gap-6">
              <SpeciesFactCard
                slug={detail.slug}
                commonName={detail.common_name}
                scientificName={detail.species}
              />
              <ShiftMap
                key={`${detail.slug}-${method}`}
                data={detail}
                method={method}
                yearPoints={yearPoints?.slug === detail.slug ? yearPoints : null}
              />
            </div>
            {/* Sticky so the stat tiles stay in view while scrolling past
                the map on tall viewports -- only on lg+, where the sidebar
                has its own column to stick within. */}
            {/* @container: ResultsPanel's own 2-column breakpoint is a
                container query (see ResultsPanel.tsx), not a viewport one --
                it needs to stay 1 column in this fixed-360px sidebar even
                on a very wide screen, but still go 2-column on a tablet
                viewport where this same div is much wider (stacked, no
                sidebar yet below `lg`). A viewport-based sm: breakpoint
                can't tell those two cases apart; a container query can. */}
            <div className="min-w-0 @container lg:sticky lg:top-6">
              <ResultsPanel data={detail} method={method} />
            </div>
          </div>
        )}

        {speciesList && (
          <div
            className="fade-in-up relative z-0"
            style={{ "--fade-delay": "120ms" } as React.CSSProperties}
          >
            <SpeciesComparison speciesList={speciesList} method={method} />
          </div>
        )}

        {/* Region-wide, not species-specific -- fetches its own data once
            on mount, so it doesn't wait on speciesList either. */}
        <div
          className="fade-in-up relative z-0"
          style={{ "--fade-delay": "160ms" } as React.CSSProperties}
        >
          <WarmingTrendChart />
        </div>
      </main>
    </div>
  );
}
