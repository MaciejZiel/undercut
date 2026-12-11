import { formatInteger } from "@/lib/format";
import type { Stat } from "./stat-tiles";
import { Dash, orDash } from "./value";

type CareerTotals = { starts: number | null; wins: number | null; podiums: number | null };

const share = (part: number | null, whole: number) => (part === null ? 0 : Math.min(100, (part / whole) * 100));

/**
 * A career at a glance: wins and podiums read as one sentence over the starts, with a bar that shows how
 * much of the career they fill, and the remaining facts listed beside it. A null figure is a dash, never 0.
 */
export function CareerRecord({ label, record, facts }: { label: string; record: CareerTotals; facts: Stat[] }) {
  const { starts, wins, podiums } = record;
  const hasBar = starts !== null && starts > 0;
  const winPct = hasBar ? share(wins, starts) : 0;
  const podiumPct = hasBar ? share(podiums, starts) : 0;
  const figure = (v: number | null) => <span className="numeral text-[2.5rem] text-fg sm:text-5xl">{orDash(formatInteger(v))}</span>;

  return (
    <section aria-label={label} className="mb-12 grid gap-1 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <div className="flex flex-col justify-center rounded-xl bg-surface px-5 py-6 sm:px-7">
        <p className="flex flex-wrap items-baseline gap-x-4 gap-y-1 text-lg text-muted">
          <span className="inline-flex items-baseline gap-2 whitespace-nowrap">
            {figure(wins)}{" "}
            {wins === 1 ? "win," : "wins,"}
          </span>{" "}
          <span className="inline-flex items-baseline gap-2 whitespace-nowrap">
            {figure(podiums)}{" "}
            {podiums === 1 ? "podium" : "podiums"}
          </span>{" "}
          <span className="inline-flex items-baseline gap-2 whitespace-nowrap">
            from {figure(starts)}{" "}
            {starts === 1 ? "start" : "starts"}
          </span>
        </p>
        {hasBar && (
          <>
            <div aria-hidden="true" className="relative mt-5 h-2.5 overflow-hidden rounded-full bg-surface-3">
              <div className="absolute inset-y-0 left-0 rounded-full bg-fg/35" style={{ width: `${podiumPct}%` }} />
              <div className="absolute inset-y-0 left-0 rounded-full bg-accent" style={{ width: `${winPct}%` }} />
            </div>
            <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted">
              <span className="inline-flex items-center gap-2">
                <span aria-hidden="true" className="size-2.5 rounded-full bg-accent" />
                Won {wins === null ? <Dash /> : `${Math.round(winPct)}%`} of starts
              </span>
              <span className="inline-flex items-center gap-2">
                <span aria-hidden="true" className="size-2.5 rounded-full bg-fg/35" />
                On the podium in {podiums === null ? <Dash /> : `${Math.round(podiumPct)}%`}
              </span>
            </p>
          </>
        )}
      </div>
      <dl className="grid content-center gap-1 rounded-xl bg-surface p-2">
        {facts.map((f) => (
          <div key={f.label} className="flex items-baseline justify-between gap-4 rounded-lg px-4 py-2.5 odd:bg-surface-2">
            <dt className="text-muted">{f.label}</dt>
            <dd className="timing text-right font-bold">{orDash(f.value, f.hint)}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
