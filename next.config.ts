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
      { source: "/login", destination: routes.login, permanent: true },
      { source: "/setup", destination: routes.setup, permanent: true },
      // The demo is gone; old links land on the home page.
      { source: "/demo", destination: "/", permanent: true },
    ];
  },
  async headers() {
    return [{ source: "/(.*)", headers: [{ key: "Permissions-Policy", value: PERMISSIONS_POLICY }] }];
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
