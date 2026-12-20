import type { Metadata } from "next";

export const MOVMAK_SITE_URL = "https://www.movmak.com";
export const MOVMAK_SOCIAL_IMAGE = "/images/movmak-estate-hero.png";

type PublicPageMetadata = {
  title: string;
  description: string;
  path: string;
};

export function publicPageMetadata({ title, description, path }: PublicPageMetadata): Metadata {
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      locale: "en_NG",
      siteName: "Movmak",
      title,
      description,
      url: path,
      images: [{
        url: MOVMAK_SOCIAL_IMAGE,
        width: 1672,
        height: 941,
        alt: "A visitor presents a pass to Security at an estate gate using Movmak.",
      }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [MOVMAK_SOCIAL_IMAGE],
    },
  };
}

export const noIndexMetadata: Metadata = {
  robots: { index: false, follow: false },
};
