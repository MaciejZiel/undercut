import type { ReactNode } from "react";
import { orDash } from "./value";

export type Stat = { label: string; value: ReactNode | null; hint?: string };

/**
 * A few facts read as one line: each label followed by its figure, side by side on one tile, wrapping
 * on narrow screens. A null value is a dash, never 0.
 */
export function StatTiles({ stats, label = "Statistics" }: { stats: Stat[]; label?: string }) {
  return (
    <dl aria-label={label} className="mb-12 flex flex-wrap gap-x-8 gap-y-2 rounded-xl bg-surface px-5 py-4">
      {stats.map((s) => (
        <div key={s.label} className="flex min-w-0 items-baseline gap-2">
          <dt className="label">{s.label}</dt>
          <dd className="timing text-lg font-bold">{orDash(s.value, s.hint)}</dd>
        </div>
      ))}
    </dl>
  );
}
