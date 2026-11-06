"use client";

import Image from "next/image";
import { SPECIES_INFO } from "@/lib/speciesInfo";
import Tilt3D from "./Tilt3D";

interface SpeciesFactCardProps {
  slug: string;
  commonName: string;
  scientificName: string;
}

// Photo + a few sentences of real-world context for the selected species
// -- the computed API data only knows centroids/shift/warming numbers, not
// what the bird looks like or why it's in this study at all. Static
// content from lib/speciesInfo.ts, keyed on the same slug the API uses.
export default function SpeciesFactCard({
  slug,
  commonName,
  scientificName,
}: SpeciesFactCardProps) {
  const info = SPECIES_INFO[slug];
  if (!info) return null;

  return (
    <Tilt3D
      className="overflow-hidden rounded-lg border border-zinc-200 dark:border-zinc-700"
      maxTilt={4}
    >
      <div className="flex flex-col sm:flex-row">
        <div className="relative h-48 w-full shrink-0 sm:h-auto sm:w-48">
          <Image
            src={info.imageUrl}
            alt={`Photo of a ${commonName}`}
            fill
            sizes="(min-width: 640px) 12rem, 100vw"
            className="object-cover"
            priority={false}
          />
        </div>
        <div className="tilt-pop flex flex-1 flex-col gap-2 p-4">
          <div>
            <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">
              {commonName}
            </h3>
            <p className="text-xs italic text-zinc-500">{scientificName}</p>
          </div>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">{info.blurb}</p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            <span className="font-medium text-zinc-700 dark:text-zinc-300">
              Why it&rsquo;s tracked here:
            </span>{" "}
            {info.whyTracked}{" "}
            <a
              href={info.citation.url}
              target="_blank"
              rel="noreferrer"
              className="underline decoration-dotted underline-offset-2 hover:text-zinc-900 dark:hover:text-zinc-100"
            >
              ({info.citation.label})
            </a>
          </p>
          <p className="mt-auto text-xs text-zinc-400 dark:text-zinc-500">
            Photo:{" "}
            <a
              href={info.imageCredit.sourceUrl}
              target="_blank"
              rel="noreferrer"
              className="underline decoration-dotted underline-offset-2 hover:text-zinc-600 dark:hover:text-zinc-300"
            >
              {info.imageCredit.artist}
            </a>
            , {info.imageCredit.license}, via Wikimedia Commons ·{" "}
            <a
              href={info.wikipediaUrl}
              target="_blank"
              rel="noreferrer"
              className="underline decoration-dotted underline-offset-2 hover:text-zinc-600 dark:hover:text-zinc-300"
            >
              Wikipedia
            </a>
          </p>
        </div>
      </div>
    </Tilt3D>
  );
}
