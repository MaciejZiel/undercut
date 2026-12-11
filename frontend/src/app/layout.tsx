import type { Metadata } from "next";
import { Anybody, Hanken_Grotesk } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/providers";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { MobileTabBar } from "@/components/layout/mobile-tab-bar";
import { THEME_INIT_SCRIPT } from "@/lib/theme";
import { Suspense, ViewTransition } from "react";
import { SITE_DESCRIPTION, SITE_NAME, siteUrl } from "@/lib/seo";

// Anybody, set wide and heavy, does the place names, headings and big figures; Hanken Grotesk does the text.
const anybody = Anybody({ variable: "--font-anybody", subsets: ["latin", "latin-ext"], axes: ["wdth"], display: "swap" });
const hanken = Hanken_Grotesk({ variable: "--font-hanken", subsets: ["latin", "latin-ext"], display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: SITE_NAME, template: `%s | ${SITE_NAME}` },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  openGraph: { siteName: SITE_NAME, type: "website", locale: "en_GB", title: SITE_NAME, description: SITE_DESCRIPTION },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // suppressHydrationWarning: the inline script sets data-theme before hydration.
    <html lang="en" className={`${anybody.variable} ${hanken.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="flex min-h-full flex-col">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-accent focus:px-4 focus:py-2 focus:font-bold focus:text-accent-fg"
        >
          Skip to main content
        </a>
        <Providers>
          <SiteHeader />
          <main id="main" tabIndex={-1} className="mx-auto w-full max-w-[77.5rem] flex-1 px-4 py-8 outline-none sm:px-6 lg:px-10 lg:py-10">
            {/* Breadcrumb-ready: pages render <PageHeader breadcrumbs={...} /> at the top. */}
            <Suspense fallback={null}>
              {/* Route changes: the old page leaves fast, the new one settles in; the header and footer stay put. */}
              <ViewTransition default="page">
                <div>{children}</div>
              </ViewTransition>
            </Suspense>
          </main>
          <SiteFooter />
          <Suspense fallback={null}>
            <MobileTabBar />
          </Suspense>
        </Providers>
      </body>
    </html>
  );
}
