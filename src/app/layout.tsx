import type { Metadata, Viewport } from "next";
import Navbar from "@/components/Navbar";
import "./globals.css";
import SpotlightGrid from "@/components/SpotLightGrid";
import Script from "next/script";
import { Alumni_Sans_Pinstripe, Russo_One, Geist } from "next/font/google";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { Analytics } from "@vercel/analytics/next";

const geist = Geist({ subsets: ["latin"], variable: "--font-geist-sans" });
const alumni = Alumni_Sans_Pinstripe({ weight: "400", style: ["normal", "italic"], subsets: ["latin"], variable: "--font-alumni" });
const russo = Russo_One({ weight: "400", subsets: ["latin"], variable: "--font-russo" });

const SITE = "https://ronnelsantos.vercel.app";
const BRAND = "PANEL Digital";
const TITLE = "PANEL Digital | Ronnel Santos, Web Developer Philippines";
const DESCRIPTION =
  "PANEL Digital by Ronnel Santos builds fast, responsive business websites, portfolios, landing pages and digital products in the Philippines.";
const SERVICES = [
  "Business Website Development",
  "Personal and Portfolio Websites",
  "Landing Page Design",
  "Digital Invitations",
  "Logo and Banner Design",
  "Video Editing",
  "Digital Product Design",
];

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: TITLE, template: "%s | PANEL Digital" },
  description: DESCRIPTION,
  applicationName: BRAND,
  authors: [{ name: "Ronnel Santos", url: SITE }],
  creator: "Ronnel Santos",
  publisher: BRAND,
  category: "technology",
  keywords: [
    "Ronnel Santos",
    BRAND,
    "Web Developer Philippines",
    "Web Designer Philippines",
    "Freelance Web Developer",
    "Next.js Developer",
    "React Developer",
    "Business Website Design",
    "Landing Page Design",
    "Digital Invitation Website",
  ],
  alternates: { canonical: "/" },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 },
  },
  icons: {
    icon: [
      { url: "/favicon.ico", type: "image/x-icon" },
      { url: "/favicon-96x96.png", sizes: "96x96", type: "image/png" },
      { url: "/favicon.svg", type: "image/svg+xml" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180" }],
  },
  manifest: "/site.webmanifest",
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: SITE,
    siteName: BRAND,
    images: [{ url: "/banner.webp", width: 1200, height: 630, alt: "PANEL Digital by Ronnel Santos, web developer and designer" }],
    locale: "en_PH",
    type: "website",
  },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION, images: ["/banner.webp"] },
  verification: { google: "qcKP_9yXsgyoJ-AvtAJZbInpc7MnqqR_qDENFEQ9Cx4" },
  appleWebApp: { title: BRAND },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

// Structured data (JSON-LD): the person, the business, the site and the page
const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Person",
      "@id": `${SITE}/#person`,
      name: "Ronnel Santos",
      url: SITE,
      image: `${SITE}/ronnel.png`,
      jobTitle: "Web Developer & Web Designer",
      email: "mailto:ronnel.santos08@gmail.com",
      nationality: { "@type": "Country", name: "Philippines" },
      worksFor: { "@id": `${SITE}/#business` },
      alumniOf: { "@type": "CollegeOrUniversity", name: "Cavite State University" },
      knowsAbout: ["Web development", "Web design", "React", "Next.js", "TypeScript", "SEO"],
      sameAs: ["https://facebook.com/ronnel.santos08", "https://linkedin.com/in/ronnel-santos-16aba8280"],
    },
    {
      "@type": "ProfessionalService",
      "@id": `${SITE}/#business`,
      name: BRAND,
      url: SITE,
      logo: `${SITE}/apple-touch-icon.png`,
      address: { "@type": "PostalAddress", addressCountry: "PH" },
      sameAs: ["https://facebook.com/ronnel.santos08", "https://linkedin.com/in/ronnel-santos-16aba8280"],
      contactPoint: {
        "@type": "ContactPoint",
        contactType: "sales",
        telephone: "+639757946973",
        email: "ronnel.santos08@gmail.com",
        url: "https://m.me/ronnel.santos08",
        areaServed: "PH",
        availableLanguage: ["English", "Filipino"],
      },
      image: `${SITE}/banner.webp`,
      description: DESCRIPTION,
      founder: { "@id": `${SITE}/#person` },
      email: "ronnel.santos08@gmail.com",
      telephone: "+639757946973",
      areaServed: { "@type": "Country", name: "Philippines" },
      hasOfferCatalog: {
        "@type": "OfferCatalog",
        name: "Services",
        itemListElement: SERVICES.map((name) => ({
          "@type": "Offer",
          itemOffered: {
            "@type": "Service",
            name,
            serviceType: name,
            provider: { "@id": `${SITE}/#business` },
            areaServed: { "@type": "Country", name: "Philippines" },
          },
        })),
      },
    },
    {
      "@type": "WebSite",
      "@id": `${SITE}/#website`,
      url: SITE,
      name: BRAND,
      alternateName: ["Ronnel Santos", "Ronnel Santos Portfolio"],
      inLanguage: "en-PH",
      publisher: { "@id": `${SITE}/#business` },
    },
    {
      "@type": "ProfilePage",
      "@id": `${SITE}/#webpage`,
      url: SITE,
      name: TITLE,
      isPartOf: { "@id": `${SITE}/#website` },
      mainEntity: { "@id": `${SITE}/#person` },
      description: DESCRIPTION,
      inLanguage: "en-PH",
      primaryImageOfPage: { "@type": "ImageObject", url: `${SITE}/banner.webp`, width: 1200, height: 630 },
    },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-PH" data-scroll-behavior="smooth" className={`${geist.variable} ${alumni.variable} ${russo.variable}`}>
      <body className="relative bg-gray-50 interactive-bg overflow-y-auto">
        {/* a plain script tag, so search engines see it in the server HTML */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }}
        />

        <SpotlightGrid />
        <Navbar />

        {/* page.jsx already has the <main> element */}
        {children}

        <Script strategy="afterInteractive" src="https://www.googletagmanager.com/gtag/js?id=G-WVSCWYWTWB" />
        <Script id="google-analytics" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', 'G-WVSCWYWTWB');
          `}
        </Script>

        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
