import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // Species photos in SpeciesFactCard.tsx are hotlinked from Wikimedia
  // Commons rather than bundled as repo assets -- next/image needs the
  // remote host allow-listed to optimize them.
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "upload.wikimedia.org" },
    ],
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
