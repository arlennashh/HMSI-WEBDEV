import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});
import { ThemeProvider } from "@/components/ThemeProvider";
import { MacDialogProvider } from "@/components/MacDialogProvider";
import { MacMenuBar } from "@/components/MacMenuBar";
import { MacSpotlight } from "@/components/MacSpotlight";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { MobileGlassDock } from "@/components/MobileGlassDock";
import { DesktopMacDock } from "@/components/DesktopMacDock";
import { TopNavProgress } from "@/components/TopNavProgress";
import { VisibilityProvider } from "@/components/VisibilityProvider";
import { PwaNotificationProvider } from "@/components/PwaNotificationProvider";
import { PwaInstallPrompt } from "@/components/PwaInstallPrompt";
import { ContentProtectionGuard } from "@/components/ContentProtectionGuard";
import { GsapScrollAnimator } from "@/components/GsapScrollAnimator";
import { SmoothScrollProvider } from "@/components/SmoothScrollProvider";
import { siteConfig } from "@/data/site";
import { DEFAULT_SITE_VISIBILITY, readDb } from "@/lib/db";
import { getSiteUrl } from "@/lib/siteUrl";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f3efff" },
    { media: "(prefers-color-scheme: dark)", color: "#090612" },
  ],
};

const resolvedSiteUrl = getSiteUrl();

export const metadata: Metadata = {
  metadataBase: new URL(resolvedSiteUrl),
  title: {
    default: `${siteConfig.name} — ${siteConfig.fullName} ${siteConfig.shortCampus}`,
    template: `%s | ${siteConfig.name} ${siteConfig.shortCampus}`,
  },
  description: siteConfig.description,
  alternates: {
    canonical: "/",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "HMSI USB YPKP",
  },
  openGraph: {
    type: "website",
    locale: "id_ID",
    url: resolvedSiteUrl,
    siteName: `${siteConfig.name} ${siteConfig.shortCampus}`,
    title: `${siteConfig.name} — ${siteConfig.fullName} ${siteConfig.shortCampus}`,
    description: siteConfig.description,
    images: [
      {
        url: "/images/hero-hmsi.jpg",
        width: 1200,
        height: 630,
        alt: `${siteConfig.fullName} ${siteConfig.shortCampus}`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${siteConfig.name} — ${siteConfig.fullName} ${siteConfig.shortCampus}`,
    description: siteConfig.description,
    images: ["/images/hero-hmsi.jpg"],
  },
  keywords: [
    "HMSI",
    "Himpunan Mahasiswa Sistem Informasi",
    "Universitas Sangga Buana YPKP Bandung",
    "Sistem Informasi",
    "Absensi HMSI",
  ],
};

const organizationJsonLd = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: `${siteConfig.fullName} ${siteConfig.campus}`,
  alternateName: `${siteConfig.name} ${siteConfig.shortCampus}`,
  url: resolvedSiteUrl,
  logo: `${resolvedSiteUrl}/images/logo-hmsi.png`,
  description: siteConfig.description,
  email: siteConfig.email,
  sameAs: [siteConfig.socials.instagram, siteConfig.socials.tiktok, siteConfig.socials.youtube].filter(Boolean),
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  let initialVisibility = DEFAULT_SITE_VISIBILITY;
  try {
    const db = await readDb();
    if (db.siteVisibility) {
      initialVisibility = db.siteVisibility;
    }
  } catch {
    // fallback to default visibility
  }

  return (
    <html
      lang="id"
      className={`${plusJakarta.variable} ${jetbrainsMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem("hmsi_theme");var d=t==="dark"||(!t&&window.matchMedia("(prefers-color-scheme: dark)").matches);if(d){document.documentElement.classList.add("dark");document.documentElement.style.colorScheme="dark";document.documentElement.style.backgroundColor="#090612";}}catch(e){}})();`,
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }}
        />
      </head>
      <body className="min-h-screen flex flex-col text-slate-900 pb-28 md:pb-24">
        {/* Single-Layer Static Ambient Purple Backdrop */}
        <div className="ambient-backdrop" aria-hidden="true" />

        <ThemeProvider>
          <VisibilityProvider initialVisibility={initialVisibility}>
            <MacDialogProvider>
              <PwaNotificationProvider>
                <TopNavProgress />
                <MacMenuBar />
                <Navbar />
                <main className="flex-1">{children}</main>
                <Footer />
                <MobileGlassDock />
                <DesktopMacDock />
                <MacSpotlight />
                <PwaInstallPrompt />
                <ContentProtectionGuard />
                <SmoothScrollProvider />
                <GsapScrollAnimator />
              </PwaNotificationProvider>
            </MacDialogProvider>
          </VisibilityProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
