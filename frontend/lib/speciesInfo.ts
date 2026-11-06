// Static reference content for the species fact card and the "why this
// matters" section -- independent of the computed API data (which only
// knows centroids/shift/warming numbers, not what the bird looks like or
// why it was picked for this study). Keyed by the same slug the API uses
// (see sync_to_postgres.py's SPECIES_META).
//
// Images are hotlinked from Wikimedia Commons (stable upload.wikimedia.org
// URLs) rather than bundled into the repo as binary assets. Every entry's
// `imageCredit` carries the real photographer and license pulled from the
// Commons file's own metadata (via its API), not guessed -- see
// `sourceUrl` for the full license/author record on each file.
//
// `whyTracked` and `citation` summarize the real published sources this
// project's species list was chosen from (see the repo's gitignored
// REPORT_NOTES.md "Scope decisions and rationale" for the full writeup).

export interface SpeciesInfo {
  imageUrl: string;
  imageCredit: {
    artist: string;
    license: string;
    sourceUrl: string;
  };
  wikipediaUrl: string;
  blurb: string;
  whyTracked: string;
  citation: { label: string; url: string };
}

const CBC_CITATION = {
  label: "Cottonwood Post, 2022 (Christmas Bird Count data analysis)",
  url: "https://thecottonwoodpost.net/2022/03/14/northward-expansion-of-northern-cardinal-carolina-wren-tufted-titmouse-and-red-bellied-woodpecker/",
};

export const SPECIES_INFO: Record<string, SpeciesInfo> = {
  "red-bellied-woodpecker": {
    imageUrl:
      "https://upload.wikimedia.org/wikipedia/commons/thumb/1/12/Red-bellied_Woodpecker-27527.jpg/960px-Red-bellied_Woodpecker-27527.jpg",
    imageCredit: {
      artist: "Ken Thomas",
      license: "Public domain",
      sourceUrl:
        "https://commons.wikimedia.org/wiki/File:Red-bellied_Woodpecker-27527.jpg",
    },
    wikipediaUrl: "https://en.wikipedia.org/wiki/Red-bellied_woodpecker",
    blurb:
      "A medium-sized woodpecker with a vivid red cap and nape — despite the name, the belly shows only a faint reddish wash. Breeds mainly in the eastern US, from Florida north into southern Canada.",
    whyTracked:
      "One of the three original species in this study, picked for a well-documented northward push into the upper Midwest.",
    citation: CBC_CITATION,
  },
  "carolina-wren": {
    imageUrl:
      "https://upload.wikimedia.org/wikipedia/commons/thumb/d/d3/Carolina_wren_(14391).jpg/960px-Carolina_wren_(14391).jpg",
    imageCredit: {
      artist: "Rhododendrites",
      license: "CC BY-SA 4.0",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Carolina_wren_(14391).jpg",
    },
    wikipediaUrl: "https://en.wikipedia.org/wiki/Carolina_wren",
    blurb:
      "A small, famously loud wren common across the eastern US. Severe winters cap how far north it can survive year-round, which makes its range edge especially sensitive to winter warming.",
    whyTracked:
      "One of the three original species in this study, picked for a well-documented northward push into the upper Midwest.",
    citation: CBC_CITATION,
  },
  "tufted-titmouse": {
    imageUrl:
      "https://upload.wikimedia.org/wikipedia/commons/thumb/2/27/Tufted_titmouse_(84917).jpg/960px-Tufted_titmouse_(84917).jpg",
    imageCredit: {
      artist: "Rhododendrites",
      license: "CC BY-SA 4.0",
      sourceUrl:
        "https://commons.wikimedia.org/wiki/File:Tufted_titmouse_(84917).jpg",
    },
    wikipediaUrl: "https://en.wikipedia.org/wiki/Tufted_titmouse",
    blurb:
      "Gray above, white below, with a rusty wash on the flanks and a small crest. Backyard bird feeders are credited with helping it expand north into Ontario and Quebec over the last century.",
    whyTracked:
      "One of the three original species in this study, picked for a well-documented northward push into the upper Midwest.",
    citation: CBC_CITATION,
  },
  "northern-cardinal": {
    imageUrl:
      "https://upload.wikimedia.org/wikipedia/commons/thumb/5/5c/Male_northern_cardinal_in_Central_Park_(52612).jpg/960px-Male_northern_cardinal_in_Central_Park_(52612).jpg",
    imageCredit: {
      artist: "Rhododendrites",
      license: "CC BY-SA 4.0",
      sourceUrl:
        "https://commons.wikimedia.org/wiki/File:Male_northern_cardinal_in_Central_Park_(52612).jpg",
    },
    wikipediaUrl: "https://en.wikipedia.org/wiki/Northern_cardinal",
    blurb:
      "Males are unmistakable: bright red overall with a black face mask and crest. The state bird of seven US states, and abundant across this whole study region in both time periods.",
    whyTracked:
      "Added alongside the original three for the same documented CBC-tracked range expansion; abundant enough that data density isn't a concern.",
    citation: CBC_CITATION,
  },
  "carolina-chickadee": {
    imageUrl:
      "https://upload.wikimedia.org/wikipedia/commons/thumb/5/56/Carolina_Chickadee1_by_Dan_Pancamo.jpg/960px-Carolina_Chickadee1_by_Dan_Pancamo.jpg",
    imageCredit: {
      artist: "Dan Pancamo",
      license: "CC BY-SA 2.0",
      sourceUrl:
        "https://commons.wikimedia.org/wiki/File:Carolina_Chickadee1_by_Dan_Pancamo.jpg",
    },
    wikipediaUrl: "https://en.wikipedia.org/wiki/Carolina_chickadee",
    blurb:
      "Nearly identical to the Black-capped Chickadee, with a black cap/bib and white cheeks. Its range covers only the southern half of this study's region — the north is Black-capped territory, so expect sparser data up there.",
    whyTracked:
      "The best-quantified case in this study: a 2014 Current Biology paper tracked its hybrid zone with the Black-capped Chickadee moving north roughly 0.7 miles a year, tied directly to a shifting winter-temperature line.",
    citation: {
      label: "Taylor et al., Current Biology (2014)",
      url: "https://news.cornell.edu/stories/2014/03/warming-temperatures-push-chickadees-northward",
    },
  },
  "black-vulture": {
    imageUrl:
      "https://upload.wikimedia.org/wikipedia/commons/thumb/c/cc/Black_vulture_(Coragyps_atratus_brasiliensis)_Peten.jpg/960px-Black_vulture_(Coragyps_atratus_brasiliensis)_Peten.jpg",
    imageCredit: {
      artist: "Charles J. Sharp",
      license: "CC BY-SA 4.0",
      sourceUrl:
        "https://commons.wikimedia.org/wiki/File:Black_vulture_(Coragyps_atratus_brasiliensis)_Peten.jpg",
    },
    wikipediaUrl: "https://en.wikipedia.org/wiki/Black_vulture",
    blurb:
      "Glossy black with a featherless gray-black head. The most dramatic expansion story in this dataset — roughly 50 years of range growth north into the Midwest and Northeast.",
    whyTracked:
      "Caveat worth knowing: researchers tie this expansion to both warming winters AND increased food from roadkill and human sources — unlike the other five species here, it isn't a clean climate-only signal. It was also nearly absent from this study's region in the earlier period, so its early-period centroid rests on a small, noisy sample.",
    citation: {
      label: "Brown MS thesis w/ Rushing, Kohl Wildlife Lab (2024)",
      url: "https://kohlwildlifelab.com/vultureexpansion/",
    },
  },
};
