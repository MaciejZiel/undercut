import { Suspense } from "react";
import type { Metadata } from "next";
import { ChampionshipSection, LastRaceSection, NextRaceSection } from "@/components/dashboard/sections";
import { JsonLd } from "@/components/seo/json-ld";
import { siteUrl } from "@/lib/seo";

export const metadata: Metadata = {
  title: { absolute: "Undercut: F1 stats, race analysis and predictions" },
  description: "The next Formula 1 race weekend, the latest podium and the championship top five.",
  alternates: { canonical: "/" },
};

function HeroSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_23.5rem]" role="status" aria-busy="true">
      <span className="sr-only">Loading the race weekend…</span>
      <div className="skeleton h-96" aria-hidden="true" />
      <div className="skeleton h-96" aria-hidden="true" />
    </div>
  );
}

function PanelSkeleton({ label }: { label: string }) {
  return (
    <div role="status" aria-busy="true" className="skeleton h-80">
      <span className="sr-only">{label}</span>
    </div>
  );
}

const stagger = (i: number) => ({ "--i": i }) as React.CSSProperties;

export default function DashboardPage() {
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebApplication",
          name: "Undercut",
          url: `${siteUrl()}/`,
          description: "Formula 1 stats since 1950, lap by lap race analysis and a prediction game. Unofficial fan site.",
          applicationCategory: "SportsApplication",
          operatingSystem: "Any (web browser)",
          isAccessibleForFree: true,
          offers: { "@type": "Offer", price: "0", priceCurrency: "EUR" },
          sameAs: "https://github.com/MaciejZiel/undercut",
          author: { "@type": "Person", name: "Maciej Zieliński", url: "https://maciejzielinski.dev/" },
        }}
      />
      <h1 className="sr-only">Undercut: next race weekend, latest podium and championship standings</h1>
      <Suspense fallback={<HeroSkeleton />}>
        <NextRaceSection />
      </Suspense>
      <div className="grid grid-cols-1 items-start gap-4 pt-6 lg:grid-cols-2 lg:gap-6">
        <div className="rise rounded-[1.25rem] bg-surface p-5 sm:p-7" style={stagger(1)}>
          <Suspense fallback={<PanelSkeleton label="Loading the latest race" />}>
            <LastRaceSection />
          </Suspense>
        </div>
        <div className="rise rounded-[1.25rem] bg-surface p-5 sm:p-7" style={stagger(2)}>
          <Suspense fallback={<PanelSkeleton label="Loading the standings" />}>
            <ChampionshipSection />
          </Suspense>
        </div>
      </div>
    </>
  );
}
