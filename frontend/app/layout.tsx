import type { Metadata } from "next";
import "./globals.css";

// Plain system fonts instead of next/font/google -- that fetches font
// files from Google Fonts at build time, which fails if the build machine
// has no route to fonts.googleapis.com (as this sandbox doesn't). System
// fonts render instantly with zero network dependency and look fine here.

export const metadata: Metadata = {
  title: "Bird Range-Shift Tracker",
  description:
    "Visualizing how bird species' ranges have shifted alongside regional warming.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
