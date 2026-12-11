import Link from "next/link";
import type { components } from "@/lib/api/client";
import { circuitHref, roundHref } from "@/lib/routes";
import { formatInteger, formatLapTime, formatLength } from "@/lib/format";
import { AddToCalendar } from "@/components/calendar/add-to-calendar";
import { TrackOutline } from "@/components/catalog/track-outline";
import { ArrowRightIcon } from "@/components/ui/icons";
import { Countdown } from "./countdown";
import { WeekendSchedule } from "./weekend-schedule";

type Session = components["schemas"]["CalendarSession"];
type CircuitDetail = components["schemas"]["CircuitDetail"];

const stagger = (i: number) => ({ "--i": i }) as React.CSSProperties;

/** "25 OCT" from an ISO date, always UTC so the server and the browser agree. */
function dayMonth(iso: string): string {
  const d = new Date(`${iso.slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }).format(d).toUpperCase();
}

/** The place name with its last word lit in the accent: "LAS" white, "VEGAS" amber. */
function Headline({ text }: { text: string }) {
  const words = text.trim().split(/\s+/);
  const last = words.pop();
  return (
    <>
      {words.length > 0 && <span className="block">{words.join(" ")}</span>}{" "}
      <span className="block text-accent">{last}</span>
    </>
  );
}

/** The next race weekend: the place set huge over the circuit, the clock and every session in the viewer's time zone. */
export function NextRaceCard({
  year,
  round,
  name,
  date,
  circuit,
  raceStartUtc,
  sessions,
  circuitDetail = null,
}: {
  year: number;
  round: number;
  name: string;
  date?: string;
  circuit: { slug: string; name: string; country?: string | null; locality?: string | null };
  /** Exact lights-out moment when known; otherwise only the date is shown. */
  raceStartUtc: string | null;
  sessions: Session[];
  /** Drawing and records of the circuit, when known. Nothing is drawn without an outline. */
  circuitDetail?: CircuitDetail | null;
}) {
  const place = [circuit.locality, circuit.country].filter(Boolean).join(", ");
  // The headline is the place people say ("Austin"), the race name sits under it.
  const headline = circuit.locality ?? name.replace(/ Grand Prix.*$/, "");
  const day = date ? dayMonth(date) : "";
  return (
    <article aria-labelledby="next-race-h" className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_24rem] lg:gap-10">
      <div className="relative flex flex-col pt-4 sm:min-h-[30rem] sm:pt-6 lg:min-h-[36rem] lg:pt-10">
        {circuitDetail?.outline && (
          <TrackOutline
            outline={circuitDetail.outline}
            name={circuit.name}
            lapMs={circuitDetail.lap_record_ms}
            seed={circuit.slug}
            trail
            className="pointer-events-none absolute -right-2 top-0 hidden h-full max-h-[38rem] w-auto max-w-[55%] sm:block lg:right-0"
          />
        )}
        <h2 id="next-race-h" className="display relative text-[clamp(3.25rem,9vw,6rem)]">
          <Link href={roundHref(year, round)} className="t-fast hover:opacity-80">
            <Headline text={headline} />
          </Link>
        </h2>
        <p className="relative mt-6 text-lg font-semibold">
          {name}, round {round}
        </p>
        <p className="relative mt-0.5 text-[0.9375rem] text-muted">
          <Link href={circuitHref(circuit.slug)} className="underline-offset-4 hover:text-fg hover:underline">
            {circuit.name}
          </Link>
          {place && `, ${place}`}
          {day && ` · race ${day}`}
        </p>
        <CircuitFacts detail={circuitDetail} />
        <div className="relative mt-8 flex flex-wrap items-center gap-2.5">
          <Link
            href={roundHref(year, round)}
            className="press nudge inline-flex min-h-12 items-center gap-2 rounded-full bg-accent px-6 text-sm font-bold text-accent-fg hover:bg-accent-hover"
          >
            Weekend details <ArrowRightIcon className="size-4" />
          </Link>
          <AddToCalendar
            year={year}
            round={round}
            label="Add to my calendar"
            className="press min-h-12 items-center rounded-full bg-surface-2 px-6 hover:bg-surface-3 hover:text-fg"
          />
        </div>
      </div>
      <aside
        aria-labelledby="weekend-h"
        className="rise self-start rounded-[1.25rem] bg-surface p-5 sm:p-6 lg:mt-8"
        style={stagger(2)}
      >
        <h3 id="weekend-h" className="label">
          Lights out in
        </h3>
        <div className="mt-3 min-h-[5.5rem]">
          {raceStartUtc ? <Countdown target={raceStartUtc} clock /> : <p className="text-sm text-muted">Start time to be confirmed</p>}
        </div>
        <div className="mt-4">
          <WeekendSchedule sessions={sessions} />
        </div>
        <Link
          href="/predict"
          className="press nudge mt-4 flex min-h-12 items-center justify-between rounded-xl bg-fg px-5 text-sm font-bold text-bg hover:bg-accent hover:text-accent-fg"
        >
          Predict the podium
          <ArrowRightIcon className="size-4" />
        </Link>
        <Link href="/calendar" className="t-fast nudge mt-3 flex items-center justify-between px-1 py-1.5 text-sm font-semibold text-muted hover:text-fg">
          Full calendar
          <ArrowRightIcon className="size-4" />
        </Link>
      </aside>
    </article>
  );
}

/** Lap length, lap record and how many Grands Prix the place has held, as small tiles. */
function CircuitFacts({ detail }: { detail: CircuitDetail | null }) {
  if (!detail) return null;
  const record = formatLapTime(detail.lap_record_ms);
  const length = formatLength(detail.length_m);
  const items = [
    length && { label: "Lap length", value: length },
    record && { label: ["Lap record", detail.lap_record_driver, detail.lap_record_year].filter(Boolean).join(", "), value: record },
    detail.gp_count > 0 && { label: "Grands Prix here", value: formatInteger(detail.gp_count) ?? "" },
  ].filter((i): i is { label: string; value: string } => Boolean(i));
  if (items.length === 0) return null;
  return (
    <dl aria-label={`${detail.name} facts`} className="relative mt-7 flex flex-wrap gap-2">
      {items.map((i) => (
        <div key={i.label} className="flex flex-col-reverse justify-end rounded-xl bg-surface-2/90 px-4 py-2.5 backdrop-blur-sm">
          <dt className="text-[0.8125rem] text-muted">{i.label}</dt>
          <dd className="numeral text-[1.25rem]">{i.value}</dd>
        </div>
      ))}
    </dl>
  );
}
