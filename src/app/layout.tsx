import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import { Geist } from "next/font/google";
import { MOVMAK_SITE_URL, MOVMAK_SOCIAL_IMAGE } from "@/lib/seo";

const geist = Geist({ subsets: ["latin"], variable: "--font-geist", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(MOVMAK_SITE_URL),
  applicationName: "Movmak",
  title: { default: "Movmak | Estate visitor management software", template: "%s | Movmak" },
  description: "Visitor management software for estates. Residents invite visitors, Security reviews each arrival, and administrators keep clear entry and exit records.",
  openGraph: {
    type: "website",
    locale: "en_NG",
    siteName: "Movmak",
    title: "Movmak | Estate visitor management software",
    description: "Manage visitor invitations, gate decisions, and entry and exit records in one system.",
    url: "/",
    images: [{ url: MOVMAK_SOCIAL_IMAGE, width: 1672, height: 941, alt: "A visitor presents a pass to Security at an estate gate using Movmak." }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Movmak | Estate visitor management software",
    description: "Manage visitor invitations, gate decisions, and entry and exit records in one system.",
    images: [MOVMAK_SOCIAL_IMAGE],
  },
  robots: {
    index: process.env.VERCEL_ENV === "production",
    follow: process.env.VERCEL_ENV === "production",
    googleBot: { index: process.env.VERCEL_ENV === "production", follow: process.env.VERCEL_ENV === "production", "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 },
  },
  icons: { icon: "/brand/movmak-mark.svg", shortcut: "/brand/movmak-mark.svg", apple: "/brand/movmak-mark.svg" },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`h-full font-sans antialiased ${geist.variable}`}>
      <body suppressHydrationWarning className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
