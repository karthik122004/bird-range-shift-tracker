import { ImageResponse } from "next/og";

// Open Graph / share preview image for the root route. Generated at
// build time (no request-time data needed) so it costs nothing at
// runtime. Deliberately NOT a hotlinked species photo -- that would make
// this image's build-time success depend on an external fetch (Wikimedia)
// succeeding, which is exactly the kind of fragile dependency a share
// image shouldn't have. Instead it's a small branded illustration built
// from the same visual language as the real map (ShiftMap.tsx): a solid
// "earlier" dot, a solid "recent" dot, and a dashed "projection" dot,
// connected the same way they are on the actual map.
export const alt =
  "Bird Range-Shift Tracker -- six Midwest bird species tracked against the region's warming trend";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const COLOR_EARLIER = "#475569";
const COLOR_RECENT = "#ea580c";
const COLOR_PROJECTION = "#6250d6";
const COLOR_LINE = "#a8a29e";

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "88px",
          backgroundColor: "#fcfcfb",
          backgroundImage:
            "radial-gradient(900px 500px at 10% -10%, rgba(234,88,12,0.10), rgba(0,0,0,0)), radial-gradient(900px 500px at 105% 15%, rgba(22,163,74,0.10), rgba(0,0,0,0))",
          fontFamily:
            "system-ui, -apple-system, Segoe UI, Helvetica, Arial, sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "14px",
            marginBottom: "28px",
          }}
        >
          <div
            style={{
              display: "flex",
              width: "14px",
              height: "14px",
              borderRadius: "50%",
              backgroundColor: COLOR_RECENT,
            }}
          />
          <div
            style={{
              display: "flex",
              fontSize: "28px",
              fontWeight: 600,
              letterSpacing: "0.08em",
              textTransform: "uppercase",
              color: "#78716c",
            }}
          >
            Bird Range-Shift Tracker
          </div>
        </div>

        <div
          style={{
            display: "flex",
            fontSize: "68px",
            fontWeight: 700,
            lineHeight: 1.08,
            color: "#0b0b0b",
            maxWidth: "820px",
          }}
        >
          Six species. Decades of range shift, mapped.
        </div>

        <div
          style={{
            display: "flex",
            marginTop: "28px",
            fontSize: "32px",
            lineHeight: 1.4,
            color: "#52514e",
            maxWidth: "760px",
          }}
        >
          Up to 390 km of observed northward range shift, tracked
          species-by-species against the upper Midwest&rsquo;s warming
          trend since 1995.
        </div>

        {/* Decorative flight-path motif, echoing the real map's own
            earlier (solid slate) -> recent (solid orange) -> projection
            (dashed violet) markers -- see ShiftMap.tsx. Plain SVG rather
            than CSS transforms/positioning, which Satori supports more
            reliably for arbitrary line angles. */}
        <svg
          width="300"
          height="220"
          viewBox="0 0 300 220"
          style={{ position: "absolute", right: "90px", top: "160px" }}
        >
          <line
            x1="40"
            y1="190"
            x2="150"
            y2="90"
            stroke={COLOR_LINE}
            strokeWidth="4"
          />
          <line
            x1="150"
            y1="90"
            x2="255"
            y2="25"
            stroke={COLOR_PROJECTION}
            strokeWidth="4"
            strokeDasharray="3 11"
            strokeLinecap="round"
          />
          <circle cx="40" cy="190" r="16" fill={COLOR_EARLIER} />
          <circle cx="150" cy="90" r="18" fill={COLOR_RECENT} />
          <circle
            cx="255"
            cy="25"
            r="15"
            fill="none"
            stroke={COLOR_PROJECTION}
            strokeWidth="4"
            strokeDasharray="2 8"
          />
        </svg>
      </div>
    ),
    { ...size },
  );
}
