import { Suspense } from "react";
import Link from "next/link";
import { ThisDaySection } from "@/components/dashboard/sections";
import { PageHeader } from "@/components/ui/page-header";
import { ArrowRightIcon } from "@/components/ui/icons";
import { ARCHIVE_LINKS } from "@/lib/nav";

export const metadata = { title: "Archive" };

export default function CatalogPage() {
  return (
    <>
      <PageHeader title="Archive" description="Browse the sport by driver, team, track or year." />
      <ul className="grid max-w-3xl gap-1">
        {ARCHIVE_LINKS.map((l) => (
          <li key={l.href}>
            <Link
              href={l.href}
              className="press nudge group flex min-h-20 items-center gap-4 rounded-xl bg-surface px-5 py-4 hover:bg-surface-2 sm:px-6"
            >
              <span className="flex min-w-0 flex-1 flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
                <span className="heading text-xl sm:text-2xl">{l.label}</span>
                <span className="text-muted">{l.hint}</span>
              </span>
              <ArrowRightIcon className="shrink-0 text-muted group-hover:text-accent" />
            </Link>
          </li>
        ))}
      </ul>
      <div className="mt-8 max-w-3xl">
        <Suspense fallback={null}>
          <ThisDaySection />
        </Suspense>
      </div>
    </>
  );
}
