import { Suspense } from "react";
import { connection } from "next/server";
import type { Metadata } from "next";
import { seasonDescription } from "@/lib/seo-descriptions";
import { pageMetadata } from "@/lib/seo";
import { notFound } from "next/navigation";
import Link from "next/link";
import { PageHeader } from "@/components/ui/page-header";
import { DetailPageSkeleton } from "@/components/states/page-skeletons";
import { EmptyState } from "@/components/states/empty-state";
import { ArrowRightIcon } from "@/components/ui/icons";
import { LoadingSkeleton } from "@/components/states/loading-skeleton";
import { SeasonMatrixSection } from "@/components/season/matrix";
import { CalendarTable } from "@/components/catalog/season-tables";
import { getSeason } from "@/lib/api/queries";
import { seasonHref } from "@/lib/routes";
import { parseIntParam } from "@/lib/url";

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

/** The season in one line instead of a row of number tiles: rounds held, how many are done, sprints, cancellations. */
function seasonFacts(held: number, completed: number, sprints: number, cancelled: number): string {
  if (held === 0) return cancelled > 0 ? `${plural(cancelled, "round")} cancelled.` : "";
  const done = completed === held ? (held === 1 ? "completed" : "all completed") : completed === 0 ? "none raced yet" : `${completed} completed`;
  const sprint = sprints > 0 ? `, ${sprints} of them with a sprint` : "";
  const gone = cancelled > 0 ? ` ${plural(cancelled, "round")} cancelled.` : "";
  return `${plural(held, "round")}, ${done}${sprint}.${gone}`;
}

const pill = "t-fast inline-flex min-h-9 items-center gap-2 rounded-full bg-surface-2 px-4 text-sm font-semibold hover:bg-surface-3";

function parseYear(raw: string) {
  return parseIntParam(raw, { min: 1950, max: 2100 });
}

export async function generateMetadata({ params }: PageProps<"/seasons/[year]">): Promise<Metadata> {
  const year = parseYear((await params).year);
  const season = year ? await getSeason(year) : null;
  if (!season) return { title: "Season not found" };
  return pageMetadata({
    title: `${season.year} season`,
    description: seasonDescription(season),
    path: seasonHref(season.year),
  });
}

export default function SeasonPage({ params }: PageProps<"/seasons/[year]">) {
  return (
    <Suspense fallback={<DetailPageSkeleton />}>
      <SeasonDetail params={params} />
    </Suspense>
  );
}

async function SeasonDetail({ params }: { params: PageProps<"/seasons/[year]">["params"] }) {
  const year = parseYear((await params).year);
  const season = year ? await getSeason(year) : null;
  if (!season) notFound();

  // The "next season" link depends on today's date, so this page renders per request.
  await connection();
  const today = new Date().toISOString().slice(0, 10);
  const held = season.rounds.filter((r) => !r.is_cancelled);
  const completed = held.filter((r) => r.winner).length;
  const cancelled = season.rounds.length - held.length;
  const facts = seasonFacts(held.length, completed, season.sprint_rounds, cancelled);

  return (
    <>
      <PageHeader
        title={`${season.year} season`}
        description={season.name && season.name !== String(season.year) ? season.name : undefined}
        breadcrumbs={[{ label: "Seasons", href: "/seasons" }, { label: String(season.year) }]}
      >
        {facts && <p className="mt-3 max-w-prose text-base text-muted sm:text-lg">{facts}</p>}
        <nav aria-label="Other seasons" className="mt-5 flex flex-wrap gap-2">
          {season.year > 1950 && (
            <Link href={seasonHref(season.year - 1)} className={pill}>
              <ArrowRightIcon aria-hidden="true" className="size-4 rotate-180 text-muted" />
              {season.year - 1}
            </Link>
          )}
          {season.year < Number(today.slice(0, 4)) && (
            <Link href={seasonHref(season.year + 1)} className={pill}>
              {season.year + 1}
              <ArrowRightIcon aria-hidden="true" className="size-4 text-muted" />
            </Link>
          )}
        </nav>
      </PageHeader>
      <section aria-labelledby="calendar-h">
        <h2 id="calendar-h" className="mb-3 heading text-xl sm:text-[1.375rem]">
          Calendar
        </h2>
        {season.rounds.length === 0 ? (
          <EmptyState title="No rounds yet" description="The calendar for this season has not been published." />
        ) : (
          <CalendarTable year={season.year} rounds={season.rounds} today={today} />
        )}
      </section>
      <section aria-labelledby="matrix-h" className="mt-12">
        <h2 id="matrix-h" className="mb-3 heading text-xl sm:text-[1.375rem]">
          Results matrix
        </h2>
        <Suspense fallback={<LoadingSkeleton variant="table" rows={10} label="Loading the results matrix" />}>
          <SeasonMatrixSection year={season.year} />
        </Suspense>
      </section>
    </>
  );
}
