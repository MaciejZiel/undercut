import type { ReactNode } from "react";
import { Breadcrumbs, type Crumb } from "@/components/layout/breadcrumbs";

const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;

/**
 * Detail page header: the name set large on a panel washed with the team colour from the left, and
 * the page's actions (follow, compare) in one row underneath.
 */
export function EntityHeader({
  title,
  subtitle,
  breadcrumbs,
  accentColor,
  children,
}: {
  title: string;
  subtitle?: ReactNode;
  breadcrumbs: Crumb[];
  accentColor?: string | null;
  children?: ReactNode;
}) {
  const tint = accentColor && HEX.test(accentColor) ? accentColor : null;
  return (
    <div className="mb-8">
      <Breadcrumbs items={breadcrumbs} />
      <div
        className="rounded-[1.25rem] bg-surface px-5 py-6 sm:px-8 sm:py-8"
        style={tint ? { backgroundImage: `linear-gradient(120deg, color-mix(in srgb, ${tint} 22%, transparent), transparent 65%)` } : undefined}
      >
        <h1 className="display text-[clamp(1.5rem,6.75vw,3.75rem)]">{title}</h1>
        {subtitle && <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-muted">{subtitle}</div>}
        {children && <div className="mt-6 flex flex-wrap items-center gap-2.5">{children}</div>}
      </div>
    </div>
  );
}
