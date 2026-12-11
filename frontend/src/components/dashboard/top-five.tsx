import Link from "next/link";
import { ArrowRightIcon } from "@/components/ui/icons";
import type { components } from "@/lib/api/client";
import type { StandingsKind } from "@/lib/api/queries";
import { formatPoints } from "@/lib/format";
import { ConstructorLink, DriverLink } from "@/components/ui/entity-links";
import { Dash } from "@/components/ui/value";

type TopStandings = components["schemas"]["TopStandings"];

const COPY = {
  drivers: { title: "Drivers", href: "/standings/drivers", noun: "Driver" },
  constructors: { title: "Constructors", href: "/standings/constructors", noun: "Constructor" },
} as const;

const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;
const stagger = (i: number) => ({ "--i": i }) as React.CSSProperties;

/** A championship top five on tiles: position, a team-colour chip beside the name, points and the gap to the leader. */
export function TopFive({ kind, standings }: { kind: StandingsKind; standings: TopStandings }) {
  const copy = COPY[kind];
  const rows = standings.entries.slice(0, 5);
  const leader = Math.max(...rows.map((r) => r.points), 1);
  return (
    <div>
      <ol className="grid gap-1" aria-label={`${copy.title} championship top five${standings.season ? `, ${standings.season}` : ""}`}>
        {rows.map((row, index) => {
          const behind = leader - row.points;
          const color = row.color && HEX.test(row.color) ? row.color : null;
          return (
            <li
              key={row.slug}
              style={stagger(index + 3)}
              className="rise t-fast grid min-h-[3.5rem] grid-cols-[2.25rem_0.375rem_minmax(0,1fr)_auto] items-center gap-x-3.5 rounded-xl bg-surface-2 px-4 py-2.5 hover:bg-surface-3"
            >
              <span className="numeral text-[1.25rem] text-muted">
                <span className="sr-only">Position </span>
                {row.position ?? <Dash />}
              </span>
              <span aria-hidden="true" className="h-8 w-1.5 rounded-full" style={{ backgroundColor: color ?? "var(--line-strong)" }} />
              <span className="min-w-0 leading-tight">
                <span className="block truncate text-[0.9375rem] font-bold">
                  {kind === "drivers" ? (
                    <DriverLink slug={row.slug} name={row.name} stretch />
                  ) : (
                    <ConstructorLink slug={row.slug} name={row.name} dot={false} stretch />
                  )}
                </span>
                {kind === "drivers" && row.team_name && <span className="mt-0.5 block truncate text-[0.8125rem] text-muted">{row.team_name}</span>}
              </span>
              <span className="text-right leading-tight">
                <span className="numeral block text-[1.375rem]">{formatPoints(row.points) ?? <Dash />}</span>
                {behind > 0 && <span className="block text-[0.8125rem] tabular-nums text-muted">−{formatPoints(behind)}</span>}
              </span>
            </li>
          );
        })}
      </ol>
      <Link href={copy.href} className="label nudge mt-4 inline-flex items-center gap-1 whitespace-nowrap hover:text-fg">
        Full table <ArrowRightIcon className="size-3.5" />
      </Link>
    </div>
  );
}
