/**
 * The public address of this deployment, for the sitemap and absolute links.
 * SITE_URL wins; on Vercel the production domain is known without it.
 */
export const SITE_URL = (
  process.env.SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000")
).replace(/\/+$/, "");
