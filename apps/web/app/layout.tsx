import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { IBM_Plex_Sans, Inter, Manrope } from "next/font/google";
import { AdminChrome } from "@/components/admin-surface";
import { SiteFooter } from "@/components/site-footer";
import { SiteFooterSession } from "@/components/site-footer-session";
import { SiteHeaderSession } from "@/components/site-header-session";
import { FormViewportGuard } from "@/components/form-viewport-guard";
import { AuthHashListener } from "@/components/auth-hash-session";
import { DeploymentRecovery } from "@/components/deployment-recovery";
import { DevIndicatorFavicon } from "@/components/dev-indicator-favicon";
import "./globals.css";

const manrope = Manrope({ subsets: ["latin"], variable: "--font-manrope", display: "swap" });
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const plex = IBM_Plex_Sans({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-plex", display: "swap" });

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export const metadata: Metadata = {
  title: { default: "ZAKYRON — Every life is part of humanity's story", template: "%s · ZAKYRON" },
  description: "ZAKYRON is a global human archive and human-development intelligence institution dedicated to preserving human stories, understanding how people live and die, and helping protect future generations.",
  applicationName: "ZAKYRON",
  appleWebApp: { capable: true, title: "ZAKYRON", statusBarStyle: "black-translucent" },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "48x48", type: "image/x-icon" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/emblem.png", sizes: "512x512", type: "image/png" },
      { url: "/icon.svg", type: "image/svg+xml" },
    ],
    apple: [
      { url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
      { url: "/apple-touch-icon-precomposed.png", sizes: "180x180", type: "image/png" },
    ],
    shortcut: ["/apple-touch-icon.png"],
  },
  manifest: "/manifest.webmanifest",
  openGraph: {
    title: "ZAKYRON — Every life is part of humanity's story",
    description: "Remembering the past. Understanding the present. Helping protect the future.",
    siteName: "ZAKYRON",
    type: "website",
  },
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${manrope.variable} ${inter.variable} ${plex.variable} h-full`}>
      <body className="flex min-h-full flex-col antialiased">
        <FormViewportGuard />
        <AuthHashListener />
        <DeploymentRecovery />
        <DevIndicatorFavicon />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <link rel="apple-touch-icon-precomposed" href="/apple-touch-icon-precomposed.png" />
        <link rel="preload" href="/earth/zakyron-globe.jpg" as="image" />
        <a href="#content" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-30 focus:bg-ivory focus:px-3 focus:py-2">Skip to content</a>
        <Suspense fallback={<div id="content" className="flex flex-1 flex-col" />}>
          <AdminChrome
            header={<Suspense fallback={<header className="h-16 border-b border-line bg-ivory" aria-label="Loading navigation" />}><SiteHeaderSession /></Suspense>}
            footer={<Suspense fallback={<SiteFooter />}><SiteFooterSession /></Suspense>}
          >
            <div id="content" className="flex flex-1 flex-col">{children}</div>
          </AdminChrome>
        </Suspense>
      </body>
    </html>
  );
}
