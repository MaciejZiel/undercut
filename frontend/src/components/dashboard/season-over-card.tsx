import Link from "next/link";
import type { components } from "@/lib/api/client";
import { driverHref, seasonHref } from "@/lib/routes";
import { formatInteger, formatPoints } from "@/lib/format";
import { TrackOutline } from "@/components/catalog/track-outline";
import { ArrowRightIcon } from "@/components/ui/icons";
import { Headline } from "./next-race-card";

type Standings = components["schemas"]["Dashboard"]["driver_standings"];
type CircuitDetail = components["schemas"]["CircuitDetail"];

const stagger = (i: number) => ({ "--i": i }) as React.CSSProperties;

/**
 * Between the last race and the next calendar: the champion takes the place of the next race,
 * set over the circuit of the finale, and the aside says when the countdown comes back.
 */
export function SeasonOverCard({
  drivers,
  constructors,
  finale,
  finaleCircuit = null,
  nextSeason = null,
}: {
  drivers: Standings;
  constructors: Standings;
  finale: { name: string; circuit: { slug: string; name: string } } | null;
  finaleCircuit?: CircuitDetail | null;
  /** The newest season after this one, when its calendar is out. */
  nextSeason?: { year: number; rounds: number } | null;
}) {
  const year = drivers.season;
  const [champion, runnerUp] = drivers.entries;
  const team = constructors.entries[0];
  if (!champion || year == null) return null;
  const margin = runnerUp ? champion.points - runnerUp.points : null;
  return (
    <article aria-labelledby="season-over-h" className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_24rem] lg:gap-10">
      <div className="relative flex flex-col pt-4 sm:min-h-[28rem] sm:pt-6 lg:min-h-[34rem] lg:pt-10">
        {finaleCircuit?.outline && finale && (
          <TrackOutline
            outline={finaleCircuit.outline}
            name={finale.circuit.name}
            lapMs={finaleCircuit.lap_record_ms}
            seed={finale.circuit.slug}
            trail
            className="pointer-events-none absolute -right-2 top-0 hidden h-full max-h-[36rem] w-auto max-w-[50%] sm:block lg:right-0"
          />
        )}
        <p className="relative text-lg font-semibold">The {year} season is over. Champion:</p>
        <h2 id="season-over-h" className="display relative mt-3 text-[clamp(2rem,7.4vw,4.5rem)] [overflow-wrap:normal] [word-break:normal]">
          <Link href={driverHref(champion.slug)} className="t-fast hover:opacity-80">
            <Headline text={champion.name} />
          </Link>
        </h2>
        <p className="relative mt-6 max-w-[38rem] text-[0.9375rem] leading-relaxed text-muted">
          <b className="font-semibold text-fg">{formatPoints(champion.points)} points</b> with {champion.team_name}
          {champion.wins != null && champion.wins > 0 && (
            <>
              , <b className="font-semibold text-fg">{formatInteger(champion.wins)}</b> {champion.wins === 1 ? "win" : "wins"}
            </>
          )}
          {runnerUp && margin != null && (
            <>
              , {formatPoints(margin)} ahead of {runnerUp.name}
            </>
          )}
          .
          {team && (
            <>
              {" "}
              {team.name} {team.name.endsWith("s") ? "take" : "takes"} the constructors&apos; title with {formatPoints(team.points)} points.
            </>
          )}
        </p>
        <div className="relative mt-8 flex flex-wrap items-center gap-2.5">
          <Link
            href={seasonHref(year)}
            className="press nudge inline-flex min-h-12 items-center gap-2 rounded-full bg-accent px-6 text-sm font-bold text-accent-fg hover:bg-accent-hover"
          >
            The {year} season <ArrowRightIcon className="size-4" />
          </Link>
          <Link
            href="/standings/drivers"
            className="press inline-flex min-h-12 items-center rounded-full bg-surface-2 px-6 text-sm font-semibold hover:bg-surface-3"
          >
            Final standings
          </Link>
        </div>
      </div>
      <aside
        aria-labelledby="next-season-h"
        className="rise self-start rounded-[1.25rem] bg-surface p-5 sm:p-6 lg:mt-8"
        style={stagger(2)}
      >
        <h3 id="next-season-h" className="label">
          Next season
        </h3>
        {nextSeason ? (
          <p className="mt-3 text-[0.9375rem] leading-relaxed">
            The {nextSeason.year} calendar is out: {formatInteger(nextSeason.rounds)} rounds. The countdown to the first one
            comes back here before its weekend.
          </p>
        ) : (
          <p className="mt-3 text-[0.9375rem] leading-relaxed">
            The {year + 1} calendar is not out yet. When it is, the countdown and the weekend schedule come back here.
          </p>
        )}
        <Link
          href={nextSeason ? `/calendar?year=${nextSeason.year}` : "/seasons"}
          className="press nudge mt-5 flex min-h-12 items-center justify-between rounded-xl bg-fg px-5 text-sm font-bold text-bg hover:bg-accent hover:text-accent-fg"
        >
          {nextSeason ? `The ${nextSeason.year} calendar` : "Every season since 1950"}
          <ArrowRightIcon className="size-4" />
        </Link>
      </aside>
    </article>
  );
}
