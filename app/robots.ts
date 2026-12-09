import type { MetadataRoute } from "next";
import { ACCOUNTS } from "@/lib/auth";
import { routes } from "@/lib/routes";
import { SITE_URL } from "@/lib/site";

/** The hosted service shows its sales pages to search engines. A personal copy stays out of them. */
export default function robots(): MetadataRoute.Robots {
  if (!ACCOUNTS) return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: { userAgent: "*", allow: ["/", routes.signup], disallow: ["/app/", "/api/", "/share/"] },
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
