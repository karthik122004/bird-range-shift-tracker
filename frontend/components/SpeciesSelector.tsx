"use client";

import { useMemo, useState } from "react";
import type { SpeciesListItem } from "@/lib/api";
import Tilt3D from "./Tilt3D";

interface SpeciesSelectorProps {
  species: SpeciesListItem[];
  selectedSlug: string | null;
  onSelect: (slug: string) => void;
}

// A simple search-as-you-type dropdown (not a native <select>) so a long
// species list stays easy to narrow down -- per the README's "pick a
// species from a dropdown or search" requirement.
export default function SpeciesSelector({
  species,
  selectedSlug,
  onSelect,
}: SpeciesSelectorProps) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return species;
    return species.filter(
      (s) =>
        s.common_name.toLowerCase().includes(q) ||
        s.species.toLowerCase().includes(q),
    );
  }, [species, query]);

  const selected = species.find((s) => s.slug === selectedSlug) ?? null;

  return (
    <div className="relative z-[1200] w-full max-w-sm">
      <label
        htmlFor="species-search"
        className="mb-1 block text-sm font-medium text-zinc-700 dark:text-zinc-300"
      >
        Species
      </label>
      <Tilt3D maxTilt={3}>
        <input
          id="species-search"
          type="text"
          value={open ? query : selected?.common_name ?? ""}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => {
            setQuery("");
            setOpen(true);
          }}
          onBlur={() => {
            // let the click on a list item register before we close the list
            setTimeout(() => setOpen(false), 100);
          }}
          placeholder="Search or pick a species…"
          autoComplete="off"
          className="w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm shadow-sm transition-shadow focus:border-zinc-500 focus:outline-none focus:ring-2 focus:ring-zinc-900/10 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50 dark:focus:ring-zinc-100/10"
        />
      </Tilt3D>
      {open && (
        <ul className="pop-in absolute z-[1200] mt-1 max-h-60 w-full overflow-auto rounded-md border border-zinc-200 bg-white shadow-lg dark:border-zinc-700 dark:bg-zinc-900">
          {filtered.length === 0 && (
            <li className="px-3 py-2 text-sm text-zinc-500">No matches</li>
          )}
          {filtered.map((s) => (
            <li key={s.slug}>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  onSelect(s.slug);
                  setQuery("");
                  setOpen(false);
                }}
                className={`block w-full px-3 py-2 text-left text-sm transition-all hover:-translate-y-px hover:bg-zinc-100 hover:shadow-sm dark:hover:bg-zinc-800 ${
                  s.slug === selectedSlug ? "bg-zinc-100 dark:bg-zinc-800" : ""
                }`}
              >
                <div className="font-medium text-zinc-900 dark:text-zinc-50">
                  {s.common_name}
                </div>
                <div className="text-xs italic text-zinc-500">{s.species}</div>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
