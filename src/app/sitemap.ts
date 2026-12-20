import type { MetadataRoute } from "next";
import { MOVMAK_SITE_URL, MOVMAK_SOCIAL_IMAGE } from "@/lib/seo";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: MOVMAK_SITE_URL, images: [`${MOVMAK_SITE_URL}${MOVMAK_SOCIAL_IMAGE}`] },
    { url: `${MOVMAK_SITE_URL}/about` },
    { url: `${MOVMAK_SITE_URL}/contact` },
    { url: `${MOVMAK_SITE_URL}/privacy` },
    { url: `${MOVMAK_SITE_URL}/terms` },
  ];
}
