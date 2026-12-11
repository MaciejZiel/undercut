import type { CSSProperties } from "react";
import type { components } from "@/lib/api/client";
import { formatPoints } from "@/lib/format";
import { EmptyState } from "@/components/states/empty-state";
import { ErrorState } from "@/components/states/error-state";
import { DriverLink, TeamBar } from "@/components/ui/entity-links";
import { Dash } from "@/components/ui/value";
import { getSeasonMatrix } from "./data";

type S = components["schemas"];
type Matrix = S["Matrix"];
type Category = S["MatrixCell"]["category"];

/**
 * Colour is never the only carrier: every category has its own drawn mark and the cell text is the
 * position. Backgrounds mix theme tokens, so they follow the light and dark themes.
 */
export const CATEGORY: Record<Category, { label: string; style: CSSProperties }> = {
  win: {
    label: "Win",
    style: { backgroundColor: "color-mix(in srgb, var(--accent) 45%, var(--surface))", fontWeight: 800 },
  },
  podium: {
    label: "Podium",
    style: { backgroundColor: "color-mix(in srgb, var(--accent) 22%, var(--surface))", fontWeight: 700 },
  },
  points: {
    label: "Points finish",
    style: { backgroundColor: "color-mix(in srgb, var(--fg-muted) 22%, var(--surface))" },
  },
  no_points: { label: "Finished outside the points", style: {} },
  dnf: {
    label: "Did not finish",
    style: { backgroundColor: "color-mix(in srgb, var(--danger) 22%, var(--surface))" },
  },
};

/** The category's shape, drawn so it keeps one size and weight whatever the font: star, triangle, dot, ring, cross. */
export function CategoryMark({ category, className = "size-2" }: { category: Category; className?: string }) {
  return (
    <svg viewBox="0 0 10 10" aria-hidden="true" data-mark={category} className={`inline-block shrink-0 ${className}`}>
      {category === "win" && <path d="M5 .6 6.3 3.6 9.6 3.9 7.1 6.1 7.9 9.4 5 7.7 2.1 9.4 2.9 6.1.4 3.9 3.7 3.6z" fill="currentColor" />}
      {category === "podium" && <path d="M5 1 9.5 9h-9z" fill="currentColor" />}
      {category === "points" && <circle cx="5" cy="5" r="3.6" fill="currentColor" />}
      {category === "no_points" && <circle cx="5" cy="5" r="3.2" fill="none" stroke="currentColor" strokeWidth="1.4" />}
      {category === "dnf" && <path d="m2 2 6 6M8 2 2 8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />}
    </svg>
  );
}

const ORDER: Category[] = ["win", "podium", "points", "no_points", "dnf"];

export function describeCell(cell: S["MatrixCell"] | null): { text: string; label: string } {
  if (cell === null) return { text: "", label: "Did not take part" };
  const meta = CATEGORY[cell.category];
  const text = cell.position !== null ? String(cell.position) : "DNF";
  const label = cell.position !== null ? `${meta.label}, position ${cell.position}` : meta.label;
  return { text, label };
}

/** Async section for the season page: fetches itself, so a failure stays inside this section. */
export async function SeasonMatrixSection({ year }: { year: number }) {
  let matrix: Matrix | null;
  try {
    matrix = await getSeasonMatrix(year);
  } catch {
    return <ErrorState title="Could not load the results matrix" description="The calendar above is still available." />;
  }
  return <SeasonMatrix matrix={matrix} />;
}

export function SeasonMatrix({ matrix }: { matrix: Matrix | null }) {
  if (!matrix || matrix.rounds.length === 0 || matrix.drivers.length === 0) {
    return (
      <EmptyState title="No results yet" description="The grid fills in as soon as race results are imported for this season." />
    );
  }
  return (
    <div>
      <ul aria-label="Legend" className="mb-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted">
        {ORDER.map((c) => (
          <li key={c} className="flex items-center gap-2">
            <span aria-hidden="true" className="grid size-6 place-items-center rounded-md bg-surface-2 text-fg" style={CATEGORY[c].style}>
              <CategoryMark category={c} className="size-2.5" />
            </span>
            {CATEGORY[c].label}
          </li>
        ))}
        <li className="flex items-center gap-2">
          <span aria-hidden="true" className="grid size-6 place-items-center rounded-md bg-surface-2">
            &mdash;
          </span>
          Did not take part
        </li>
      </ul>
      <div className="relative overflow-x-auto rounded-xl bg-surface p-1" tabIndex={0} role="region" aria-label={`${matrix.year} results matrix, scrolls horizontally`}>
        <table className="w-max border-separate border-spacing-[2px] text-sm">
          <caption className="sr-only">
            {matrix.year} race results by driver and round. Each cell shows the finishing position and a symbol for the category.
          </caption>
          <thead>
            <tr>
              <th
                scope="col"
                className="sticky left-0 z-10 min-w-44 bg-surface px-3 py-2 text-left text-sm font-semibold text-muted"
              >
                Driver
              </th>
              {matrix.rounds.map((r) => (
                <th
                  key={r.round}
                  scope="col"
                  title={r.name}
                  className="timing px-1 py-2 text-center text-sm font-semibold text-muted"
                >
                  <span aria-hidden="true">R{r.round}</span>
                  <span className="sr-only">
                    Round {r.round}, {r.name}
                  </span>
                </th>
              ))}
              <th scope="col" className="px-3 py-2 text-right text-sm font-semibold text-muted">
                Points
              </th>
            </tr>
          </thead>
          <tbody>
            {matrix.drivers.map((d) => (
              <tr key={d.slug}>
                <th
                  scope="row"
                  className="sticky left-0 z-10 whitespace-nowrap bg-surface px-3 py-1.5 text-left font-normal"
                >
                  <span className="flex items-center gap-2">
                    <span className="timing w-5 text-right text-sm text-muted">{d.position ?? <Dash />}</span>
                    <TeamBar color={d.team.color} />
                    <DriverLink slug={d.slug} name={d.name} />
                  </span>
                </th>
                {matrix.rounds.map((r, i) => {
                  const cell = d.cells[i] ?? null;
                  const { text, label } = describeCell(cell);
                  const full = `${d.name}, ${r.name}: ${label}`;
                  return (
                    <td
                      key={r.round}
                      title={full}
                      style={cell ? CATEGORY[cell.category].style : undefined}
                      className="timing h-9 min-w-12 whitespace-nowrap rounded-[4px] bg-surface-2 px-1 text-center"
                    >
                      {cell ? (
                        <>
                          <span aria-hidden="true" className="inline-flex items-center gap-1">
                            <CategoryMark category={cell.category} />
                            {text}
                          </span>
                          <span className="sr-only">{full}</span>
                        </>
                      ) : (
                        <>
                          <span aria-hidden="true" className="text-muted">
                            &mdash;
                          </span>
                          <span className="sr-only">{full}</span>
                        </>
                      )}
                    </td>
                  );
                })}
                <td className="timing px-3 text-right font-bold">{formatPoints(d.points) ?? <Dash />}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
