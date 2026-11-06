"use client";

import { useState } from "react";
import Tilt3D from "./Tilt3D";

function ChevronIcon({ open }: { open: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={`h-4 w-4 shrink-0 transition-transform duration-200 ${open ? "rotate-180" : ""}`}
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M6 9l6 6 6-6" />
    </svg>
  );
}

// A collapsed-by-default "why this matters" panel -- kept out of the way
// so the dashboard stays a dashboard first, but available for anyone who
// wants the real-world context behind the numbers (what a range-shift
// study actually measures, why these species/this region, and the
// published climate-biology sources this project's scope was built on).
export default function AboutSection() {
  const [open, setOpen] = useState(false);

  return (
    <Tilt3D
      className="rounded-lg border border-zinc-200 dark:border-zinc-700"
      maxTilt={2}
    >
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-2 px-4 py-3 text-left"
      >
        <span className="text-sm font-semibold text-zinc-800 dark:text-zinc-200">
          Why this project matters
        </span>
        <ChevronIcon open={open} />
      </button>

      {open && (
        <div className="tilt-pop space-y-3 border-t border-zinc-200 px-4 py-4 text-sm leading-relaxed text-zinc-600 dark:border-zinc-700 dark:text-zinc-400">
          <p>
            Bird range shifts are one of the most direct, measurable
            fingerprints of climate change on living things. Unlike a
            temperature record alone, a species&rsquo; range tells you climate
            change is actually reshaping where life can survive — and
            because birds are tracked by millions of citizen-scientist
            observations (via eBird and similar apps, aggregated here
            through{" "}
            <a
              href="https://www.gbif.org/"
              target="_blank"
              rel="noreferrer"
              className="underline decoration-dotted underline-offset-2 hover:text-zinc-900 dark:hover:text-zinc-100"
            >
              GBIF
            </a>
            ), they&rsquo;re one of the few groups of animals with enough
            long-term, large-scale observation data to actually measure this
            with.
          </p>
          <p>
            <span className="font-medium text-zinc-700 dark:text-zinc-300">
              The mechanism, in short:
            </span>{" "}
            every species in this study is a year-round resident, not a
            long-distance migrant. For a resident bird, what usually limits
            how far north it lives isn&rsquo;t summer habitat — it&rsquo;s
            winter survival. As winter minimum temperatures rise, individuals
            at the current northern edge of a species&rsquo; range survive
            winters they previously wouldn&rsquo;t have, the population there
            grows, and the species&rsquo; effective range creeps north over
            successive winters. That&rsquo;s the real biology behind
            comparing a species&rsquo; range shift against the region&rsquo;s
            warming trend, which is what this dashboard does for each
            species.
          </p>
          <p>
            <span className="font-medium text-zinc-700 dark:text-zinc-300">
              Why these six species, and this region:
            </span>{" "}
            all six were chosen because their northward expansion into the
            upper Midwest / Great Lakes region is already documented in
            published climate-biology research — this project isn&rsquo;t
            guessing at a pattern, it&rsquo;s independently re-measuring one
            from the same public data those studies draw on (GBIF occurrence
            records and NASA POWER regional temperature data). Each
            species&rsquo; card above links the specific study behind it.
          </p>
          <p className="text-xs text-zinc-500 dark:text-zinc-500">
            One honest limit worth stating: this dashboard computes a
            species&rsquo; range shift and the region&rsquo;s warming trend
            independently and places them side by side — a strong
            correlation between them is consistent with the winter-survival
            mechanism above, but isn&rsquo;t on its own proof of it. Other
            factors (more backyard bird feeders, more total observers, local
            habitat change) can also shift a measured centroid north, which
            is part of why this project also computes an effort-corrected
            centroid alongside the naive one.
          </p>
        </div>
      )}
    </Tilt3D>
  );
}
