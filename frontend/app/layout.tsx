import type { Metadata } from "next";
import "./globals.css";

// Plain system fonts instead of next/font/google -- that fetches font
// files from Google Fonts at build time, which fails if the build machine
// has no route to fonts.googleapis.com (as this sandbox doesn't). System
// fonts render instantly with zero network dependency and look fine here.

// The deployed production URL -- needed so the opengraph-image.tsx file
// convention's generated <meta property="og:image"> tag resolves to an
// absolute URL (without metadataBase, Next emits a relative path, which
// most link-unfurlers -- Slack, Discord, iMessage -- won't follow).
const SITE_URL = "https://bird-range-shift-tracker.vercel.app";

const TITLE = "Bird Range-Shift Tracker";
const DESCRIPTION =
  "Visualizing how bird species' ranges have shifted alongside regional warming.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: TITLE,
  description: DESCRIPTION,
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: SITE_URL,
    siteName: TITLE,
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
