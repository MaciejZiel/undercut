import Link from "next/link";
import { ArrowRightIcon } from "@/components/ui/icons";

export type Crumb = { label: string; href?: string };

/**
 * Detail pages pass their trail; the last item is the current page.
 * Desktop shows the full trail, mobile only a back link to the parent.
 */
export function Breadcrumbs({ items }: { items: Crumb[] }) {
  // A single crumb only repeats the page title above it.
  if (items.length <= 1) return null;
  const parent = [...items].reverse().find((c) => c.href);
  return (
    <>
      <nav aria-label="Breadcrumb" className="mb-4 hidden text-sm text-muted md:block">
        <ol className="flex flex-wrap items-center gap-x-2">
          {items.map((c, i) => (
            <li key={`${c.label}-${i}`} className="flex items-center gap-2">
              {c.href && i < items.length - 1 ? (
                <Link href={c.href} className="text-accent underline-offset-4 hover:underline">
                  {c.label}
                </Link>
              ) : (
                <span aria-current="page" className="text-fg">
                  {c.label}
                </span>
              )}
              {i < items.length - 1 && <span aria-hidden="true">/</span>}
            </li>
          ))}
        </ol>
      </nav>
      {parent && (
        <Link href={parent.href!} className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-fg md:hidden">
          <ArrowRightIcon className="size-4 rotate-180" />
          Back to {parent.label}
        </Link>
      )}
    </>
  );
}
