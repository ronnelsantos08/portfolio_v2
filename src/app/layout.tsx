
// src/app/layout.tsx
import type { Metadata, Viewport } from "next";
import Navbar from "@/components/Navbar";
import "./globals.css";
import SpotlightGrid from "@/components/SpotLightGrid";
import Script from "next/script";
import { Alumni_Sans_Pinstripe, Russo_One } from "next/font/google";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { Analytics } from "@vercel/analytics/next";

const alumni = Alumni_Sans_Pinstripe({
  weight: "400",
  style: ["normal", "italic"],
  subsets: ["latin"],
  variable: "--font-alumni",
});

const russo = Russo_One({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-russo",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://ronnelsantos.vercel.app"),

  title: {
    default: "WebWorks | Intelligent Web Solutions",
    template: "%s | WebWorks",
  },

  description:
    "WebWorks – Intelligent Web Solutions creates modern, responsive websites, personal portfolios, business websites, and custom digital experiences for individuals and businesses.",

  applicationName: "WebWorks",

  authors: [{ name: "Ronnel Santos" }],

  creator: "Ronnel Santos",
  publisher: "WebWorks",

  keywords: [
    "WebWorks",
    "WebWorks Intelligent Web Solutions",
    "WebWorks Philippines",
    "Web Development",
    "Website Development",
    "Business Website Development",
    "Personal Portfolio Website",
    "Custom Web Applications",
    "Digital Solutions",
    "Ronnel Santos",
  ],

  alternates: {
    canonical: "/",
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

  icons: {
    icon: [
      { url: "/favicon.ico", type: "image/x-icon" },
      { url: "/favicon-96x96.png", sizes: "96x96", type: "image/png" },
      { url: "/favicon.svg", type: "image/svg+xml" },
    ],
    apple: [
      { url: "/apple-touch-icon.png", sizes: "180x180" },
    ],
    other: [
      { rel: "manifest", url: "/site.webmanifest" },
    ],
  },

  openGraph: {
    title: "WebWorks | Intelligent Web Solutions",
    description:
      "Modern websites and practical digital solutions for individuals and businesses. Explore WebWorks by Ronnel Santos.",
    url: "https://ronnelsantos.vercel.app/",
    siteName: "WebWorks – Intelligent Web Solutions",
    images: [
      {
        url: "/banner.webp",
        width: 1200,
        height: 630,
        alt: "WebWorks – Intelligent Web Solutions",
      },
    ],
    locale: "en_PH",
    type: "website",
  },

  twitter: {
    card: "summary_large_image",
    title: "WebWorks | Intelligent Web Solutions",
    description:
      "Modern websites and digital solutions for individuals and businesses.",
    images: ["/banner.webp"],
  },

  verification: {
    google: "qcKP_9yXsgyoJ-AvtAJZbInpc7MnqqR_qDENFEQ9Cx4",
  },

  appleWebApp: {
    title: "WebWorks",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${alumni.variable} ${russo.variable}`}
    >
      <body className="relative bg-gray-50 interactive-bg overflow-y-auto">
        <SpotlightGrid />
        <Navbar />

        <main>{children}</main>

        {/* Google Analytics */}
        <Script
          strategy="afterInteractive"
          src="https://www.googletagmanager.com/gtag/js?id=G-WVSCWYWTWB"
        />

        <Script id="google-analytics" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', 'G-WVSCWYWTWB');
          `}
        </Script>

        {/* Vercel Analytics */}
        <Analytics />

        {/* Vercel Speed Insights */}
        <SpeedInsights />
      </body>
    </html>
  );
}
