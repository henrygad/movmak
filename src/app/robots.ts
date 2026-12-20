import type { MetadataRoute } from "next";
import { MOVMAK_SITE_URL } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  const isProduction = process.env.VERCEL_ENV === "production";

  return {
    rules: {
      userAgent: "*",
      allow: isProduction ? "/" : undefined,
      disallow: isProduction ? ["/app", "/auth/"] : "/",
    },
    sitemap: `${MOVMAK_SITE_URL}/sitemap.xml`,
  };
}
