import Link from "next/link";
import { ArrowRightIcon } from "@/components/ui/icons";
import type { components } from "@/lib/api/client";
import { formatInteger, formatLapTime, formatPoints, formatRaceGap } from "@/lib/format";
import { roundHref } from "@/lib/routes";
import { DriverLink } from "@/components/ui/entity-links";
import { Dash } from "@/components/ui/value";

type S = components["schemas"];

const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;
const stagger = (i: number) => ({ "--i": i }) as React.CSSProperties;

/** The last race as a short classification: the winner on a lit tile, the rest on tiles below. Time, laps and points come from the results when they are there. */
export function PodiumCards({
  year,
  round,
  name,
  podium,
  fastestLap,
  results = null,
}: {
  year: number;
  round: number | null;
  name: string;
  date?: string;
  podium: S["PodiumEntry"][];
  fastestLap: S["FastestLap"] | null;
  results?: S["RaceResult"][] | null;
}) {
  const sorted = [...podium].sort((a, b) => a.position - b.position).slice(0, 3);
  const lap = fastestLap ? formatLapTime(fastestLap.time_ms) : null;
  const resultOf = (slug: string) => results?.find((r) => r.driver.slug === slug);
  const place = name.replace(/ Grand Prix.*$/, "");
  return (
    <section aria-labelledby="podium-h">
      <div className="mb-4 flex items-start justify-between gap-4">
        <div>
          <h2 id="podium-h" className="heading text-[1.125rem] sm:text-[1.5rem]">
            Last race: {place}
          </h2>
          <p className="sr-only">{name}</p>
        </div>
        {round != null && (
          <Link href={roundHref(year, round)} className="label whitespace-nowrap pt-1 underline-offset-4 hover:text-fg hover:underline">
            Race report
          </Link>
        )}
      </div>
      <ol className="grid gap-1">
        {sorted.map((r, index) => {
          const color = r.team.color && HEX.test(r.team.color) ? r.team.color : null;
          const first = r.position === 1;
          const res = resultOf(r.driver.slug);
          const points = res?.points != null ? formatPoints(res.points) : null;
          const winnerRes = results?.find((x) => x.position === 1);
          const time = res ? formatRaceGap(res, winnerRes) : null;
          const laps = first && res?.laps != null ? formatInteger(res.laps) : null;
          return (
            <li
              key={r.driver.slug}
              style={stagger(index + 2)}
              className={`rise t-fast grid grid-cols-[1.75rem_0.375rem_minmax(0,1fr)_auto] items-center gap-x-3 sm:grid-cols-[2.25rem_0.375rem_minmax(0,1fr)_auto] sm:gap-x-3.5 rounded-xl ${first ? "bg-surface-3 px-4 py-4" : "bg-surface-2 px-4 py-3 hover:bg-surface-3"}`}
            >
              <span className={`numeral ${first ? "text-[1.75rem] text-accent" : "text-[1.25rem] text-muted"}`}>
                <span className="sr-only">Position </span>
                {r.position}
              </span>
              <span aria-hidden="true" className={`w-1.5 rounded-full ${first ? "h-10" : "h-8"}`} style={{ backgroundColor: color ?? "var(--line-strong)" }} />
              <div className="min-w-0">
                <p className={`line-clamp-2 leading-tight ${first ? "text-base sm:text-[1.3125rem] [&_a]:font-bold" : "text-base [&_a]:font-bold"}`}>
                  <DriverLink slug={r.driver.slug} name={r.driver.name} stretch />
                </p>
                <p className="mt-0.5 truncate text-[0.8125rem] text-muted">{r.team.name}</p>
              </div>
              <p className="max-w-[6.5rem] text-right text-sm leading-snug sm:max-w-none">
                {time && <b className="block tabular-nums">{time}</b>}
                <span className="text-[0.8125rem] text-muted">
                  {[laps ? `${laps} laps` : null, points ? `${points} pts` : null].filter(Boolean).join(" · ")}
                </span>
              </p>
            </li>
          );
        })}
      </ol>
      <p className="mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-sm text-muted">
        <span className="flex flex-wrap items-center gap-x-2.5">
          <span className="rounded-full bg-fastest px-2.5 py-0.5 text-xs font-bold text-bg">Fastest lap</span>
          {fastestLap ? (
            <>
              <DriverLink slug={fastestLap.driver.slug} name={fastestLap.driver.name} />
              <span className="mono text-fg">{lap ?? <Dash />}</span>
            </>
          ) : (
            <Dash label="Not available" />
          )}
        </span>
        {round != null && (
          <Link href={roundHref(year, round)} className="nudge inline-flex items-center gap-1 font-semibold text-fg hover:text-accent">
            Full results and analysis <ArrowRightIcon className="size-4 text-accent" />
          </Link>
        )}
      </p>
    </section>
  );
}
