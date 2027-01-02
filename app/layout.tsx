import { Suspense } from "react";
import type { Metadata, Viewport } from "next";
import { GeistMono } from "geist/font/mono";
import { GeistSans } from "geist/font/sans";
import { VercelAnalytics } from "@/components/vercel-analytics";
import { ACCOUNTS } from "@/lib/auth";
import { FULL_NAME } from "@/lib/brand";
import { SITE_URL } from "@/lib/site";
import "./globals.css";
import "./landing.css";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: FULL_NAME,
  description: "Track travel spending across countries and currencies.",
  appleWebApp: { capable: true, title: "Expenses", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#0a0a0a" },
    { media: "(prefers-color-scheme: dark)", color: "#161616" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${GeistSans.variable} ${GeistMono.variable} h-full antialiased`}>
      <body className="min-h-full">
        {children}
        {/* Hosted service only: self-hosted copies promise no analytics. */}
        {ACCOUNTS && <Suspense><VercelAnalytics /></Suspense>}
      </body>
    </html>
  );
}
