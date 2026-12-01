import type { Metadata, Viewport } from "next";
import "@fontsource/plus-jakarta-sans/400.css";
import "@fontsource/plus-jakarta-sans/500.css";
import "@fontsource/plus-jakarta-sans/600.css";
import "@fontsource/plus-jakarta-sans/700.css";
import "@fontsource/plus-jakarta-sans/800.css";
import "@fontsource/jetbrains-mono/400.css";
import "@fontsource/jetbrains-mono/500.css";
import "@fontsource/jetbrains-mono/600.css";
import "./globals.css";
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
import { siteConfig } from "@/data/site";
import { DEFAULT_SITE_VISIBILITY, readDb } from "@/lib/db";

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

const resolvedSiteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : process.env.VERCEL_URL
    ? `https://${process.env.VERCEL_URL}`
    : process.env.RENDER_EXTERNAL_URL || "http://localhost:3000");

export const metadata: Metadata = {
  metadataBase: new URL(resolvedSiteUrl),
  title: {
    default: `${siteConfig.name} — ${siteConfig.fullName} ${siteConfig.shortCampus}`,
    template: `%s | ${siteConfig.name} ${siteConfig.shortCampus}`,
  },
  description: siteConfig.description,
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "HMSI USB YPKP",
  },
  openGraph: {
    type: "website",
    locale: "id_ID",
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
    <html lang="id">
      <body className="min-h-screen flex flex-col text-slate-900 pb-24">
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
              </PwaNotificationProvider>
            </MacDialogProvider>
          </VisibilityProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
