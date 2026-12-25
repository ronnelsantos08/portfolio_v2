
import type { Metadata, Viewport } from "next";
import Navbar from "@/components/Navbar";
import "./globals.css";
import SpotlightGrid from "@/components/SpotLightGrid";
import Script from "next/script";
import { Alumni_Sans_Pinstripe, Russo_One, Geist } from "next/font/google";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { Analytics } from "@vercel/analytics/next";


const geist = Geist({
  subsets: ["latin"],
  variable: "--font-geist-sans",
});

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
    default: "Ronnel Santos | Web Developer & Web Designer",
    template: "%s | Ronnel Santos",
  },

  description:
    "Ronnel Santos is a web developer and designer creating modern, responsive websites, creative user interfaces, and impactful digital experiences.",

  applicationName: "Ronnel Santos Portfolio",

  authors: [{ name: "Ronnel Santos" }],
  creator: "Ronnel Santos",
  publisher: "Ronnel Santos",

  keywords: [
    "Ronnel Santos",
    "Ronnel Santos Portfolio",
    "Web Developer Philippines",
    "Web Designer Philippines",
    "Frontend Developer",
    "React Developer",
    "Next.js Developer",
    "Website Development",
    "Responsive Web Design",
    "UI Design",
    "WebWorks",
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
    title: "Ronnel Santos | Web Developer & Web Designer",
    description:
      "Explore Ronnel Santos' portfolio featuring modern websites, creative web design, and interactive digital experiences.",
    url: "https://ronnelsantos.vercel.app/",
    siteName: "Ronnel Santos Portfolio",
    images: [
      {
        url: "/banner.webp",
        width: 1200,
        height: 630,
        alt: "Ronnel Santos - Web Developer and Designer",
      },
    ],
    locale: "en_PH",
    type: "website",
  },

  twitter: {
    card: "summary_large_image",
    title: "Ronnel Santos | Web Developer & Web Designer",
    description:
      "Discover my web development projects, creative designs, and digital experiences.",
    images: ["/banner.webp"],
  },

  verification: {
    google: "qcKP_9yXsgyoJ-AvtAJZbInpc7MnqqR_qDENFEQ9Cx4",
  },

  appleWebApp: {
    title: "Ronnel Santos",
  },
};

// Structured Data (JSON-LD)
const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Person",
      "@id": "https://ronnelsantos.vercel.app/#person",
      name: "Ronnel Santos",
      url: "https://ronnelsantos.vercel.app",
      image: "https://ronnelsantos.vercel.app/ronnel.png",
      jobTitle: "Web Developer & Web Designer",
      sameAs: [
        "https://facebook.com/ronnel.santos08",
        "https://linkedin.com/in/ronnel-santos-16aba8280",
      ],
    },
    {
      "@type": "WebSite",
      "@id": "https://ronnelsantos.vercel.app/#website",
      url: "https://ronnelsantos.vercel.app",
      name: "Ronnel Santos Portfolio",
      description:
        "Personal portfolio of Ronnel Santos, showcasing web development, web design, and digital projects.",
      publisher: {
        "@id": "https://ronnelsantos.vercel.app/#person",
      },
    },
  ],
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
      className={`${geist.variable} ${alumni.variable} ${russo.variable}`}
    >
      <body className="relative bg-gray-50 interactive-bg overflow-y-auto">

        {/* Structured Data */}
        <Script
          id="structured-data"
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
          }}
        />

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
