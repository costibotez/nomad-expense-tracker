import type { NextConfig } from "next";
import { routes } from "./lib/routes";

// The app needs no camera, microphone or location.
const PERMISSIONS_POLICY = "camera=(), microphone=(), geolocation=(), payment=()";

const nextConfig: NextConfig = {
  async redirects() {
    return [
      { source: "/dashboard", destination: routes.overview, permanent: true },
      { source: "/expenses/:path*", destination: `${routes.expenses}/:path*`, permanent: true },
      { source: "/trip", destination: routes.trip, permanent: true },
      { source: "/vouchers/:path*", destination: `${routes.vouchers}/:path*`, permanent: true },
      { source: "/login", destination: routes.login, permanent: true },
      { source: "/setup", destination: routes.setup, permanent: true },
      // The demo is gone; old links land on the home page.
      { source: "/demo", destination: "/", permanent: true },
    ];
  },
  cacheComponents: true,
  partialPrefetching: true,
  async headers() {
    return [
      { source: "/(.*)", headers: [{ key: "Permissions-Policy", value: PERMISSIONS_POLICY }] },
      {
        // The service worker must always be fetched fresh, or a phone keeps an old one.
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
        ],
      },
    ];
  },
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
