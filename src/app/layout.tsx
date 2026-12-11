import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import { Geist } from "next/font/google";

const geist = Geist({ subsets: ["latin"], variable: "--font-geist", display: "swap" });

export const metadata: Metadata = {
  title: { default: "Movmak — Visitor management for estates", template: "%s | Movmak" },
  description: "Know who is expected, who is inside, and who has left with simple, accountable visitor management.",
  icons: { icon: "/brand/movmak-mark.svg", shortcut: "/brand/movmak-mark.svg", apple: "/brand/movmak-mark.svg" },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`h-full font-sans antialiased ${geist.variable}`}>
      <body suppressHydrationWarning className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
