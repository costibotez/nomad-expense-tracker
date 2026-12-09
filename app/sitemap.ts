import type { MetadataRoute } from "next";
import { ACCOUNTS } from "@/lib/auth";
import { routes } from "@/lib/routes";
import { SITE_URL } from "@/lib/site";

const LEGAL = ["privacy", "cookies", "terms", "refunds", "license"];

/**
 * The public pages of the hosted service. A personal copy has nothing to
 * list, so search engines are kept away from it entirely.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  if (!ACCOUNTS) return [];
  return [
    { url: `${SITE_URL}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE_URL}${routes.signup}`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${SITE_URL}/security`, changeFrequency: "yearly", priority: 0.5 },
    ...LEGAL.map((doc) => ({ url: `${SITE_URL}/legal/${doc}`, changeFrequency: "yearly" as const, priority: 0.3 })),
  ];
}
