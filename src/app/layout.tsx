import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import Script from "next/script";

import "./globals.css";
import "./cx-pages.css";

import { Analytics } from "@vercel/analytics/react";
import { AppShell } from "@/components/AppShell";

const SITE_URL = "https://contestx.vercel.app";
const SITE_NAME = "ContestX";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),

  applicationName: SITE_NAME,

  title: {
    default: "ContestX – Competitive Programming Contest Tracker",
    template: "%s | ContestX",
  },

  description:
    "Discover and track upcoming coding contests from Codeforces, LeetCode, CodeChef, AtCoder, HackerRank, HackerEarth, and more. Explore contest schedules in one place and never miss your next competition.",

  keywords: [
    "coding contest tracker",
    "competitive programming contests",
    "ContestX",
    "upcoming coding contests",
    "coding contest calendar",
    "programming contest calendar",
    "Codeforces contests",
    "LeetCode contests",
    "CodeChef contests",
    "AtCoder contests",
    "HackerRank contests",
    "HackerEarth contests",
    "programming competitions",
    "online coding competitions",
  ],

  category: "technology",

  creator: SITE_NAME,
  publisher: SITE_NAME,

  alternates: {
    // Canonical URLs are defined on individual pages.
    // Do not set "/" globally here.
  },

  openGraph: {
    type: "website",
    locale: "en_US",
    siteName: SITE_NAME,
    title: "ContestX – Competitive Programming Contest Tracker",
    description:
      "One place to discover and track upcoming programming contests from Codeforces, LeetCode, CodeChef, AtCoder, and more.",
    url: SITE_URL,
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "ContestX – Track competitive programming contests",
        type: "image/png",
      },
    ],
  },

  twitter: {
    card: "summary_large_image",
    title: "ContestX – Coding Contest Tracker",
    description:
      "Discover upcoming coding contests across multiple competitive programming platforms.",
    images: ["/og-image.png"],
  },

  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${SITE_URL}/#organization`,
      name: SITE_NAME,
      url: SITE_URL,
      logo: {
        "@type": "ImageObject",
        url: `${SITE_URL}/logo.png`,
      },
    },
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      name: SITE_NAME,
      alternateName: "ContestX Coding Contest Tracker",
      url: SITE_URL,
      description:
        "A platform to discover and track upcoming competitive programming contests across multiple platforms.",
      inLanguage: "en",
      publisher: {
        "@id": `${SITE_URL}/#organization`,
      },
    },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Escape HTML-sensitive characters before embedding JSON-LD.
  const structuredData = JSON.stringify(jsonLd).replace(/</g, "\\u003c");

  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${inter.variable} ${jetbrainsMono.variable} antialiased`}
      >
        <AppShell>{children}</AppShell>

        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: structuredData,
          }}
        />

        {/* Umami Analytics */}
        <Script
          src="https://glitch-umami.vercel.app/script.js"
          data-website-id="ec93707d-1b51-4f61-a5bf-62ae19804c4d"
          strategy="afterInteractive"
        />

        <Analytics />
      </body>
    </html>
  );
}
