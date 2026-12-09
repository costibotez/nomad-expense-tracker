import type { Metadata } from "next";

// A personal tracker stays out of search engines.
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function PrivateLayout({ children }: { children: React.ReactNode }) {
  return children;
}
