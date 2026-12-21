import type { components } from "@/lib/api/client";
import { formatInteger, formatPoints, fullName } from "@/lib/format";

/*
 * Meta descriptions built from each page's own figures. With one template per page type
 * ("X: career statistics, season by season results…") hundreds of pages read alike to a
 * search engine; the numbers make every description specific to its page.
 */

type Schemas = components["schemas"];

function plural(n: number, one: string, many: string): string {
  return `${formatInteger(n)} ${n === 1 ? one : many}`;
}

function yearSpan(years: number[]): string | null {
  if (years.length === 0) return null;
  const first = Math.min(...years);
  const last = Math.max(...years);
  return first === last ? `${first}` : `${first}–${last}`;
}

/** "5 podiums, 1 win and 513 points": the non-zero figures, joined as a list. */
function figures(parts: (string | null)[]): string {
  const kept = parts.filter((p): p is string => p !== null);
  if (kept.length <= 1) return kept.join("");
  return `${kept.slice(0, -1).join(", ")} and ${kept[kept.length - 1]}`;
}

/** A count worth naming: present and above zero. */
function some(n: number | null | undefined): n is number {
  return n != null && n > 0;
}

/** Everyone sharing the most wins, "Prost and Senna (4)"; null when there is nobody. */
function leaderList(leaders: { name: string; wins: number }[]): string | null {
  if (leaders.length === 0) return null;
  return `${figures(leaders.map((l) => l.name))} (${leaders[0].wins})`;
}

function careerFigures(stats: Schemas["CareerStats"]): string | null {
  const text = figures([
    some(stats.starts) ? plural(stats.starts, "start", "starts") : null,
    some(stats.titles) ? plural(stats.titles, "title", "titles") : null,
    some(stats.wins) ? plural(stats.wins, "win", "wins") : null,
    some(stats.podiums) ? plural(stats.podiums, "podium", "podiums") : null,
    some(stats.points) ? `${formatPoints(stats.points)} points` : null,
  ]);
  return text || null;
}

export function driverDescription(driver: Schemas["DriverDetail"]): string {
  const name = fullName(driver);
  const span = yearSpan(driver.seasons.map((s) => s.year));
  const who = driver.nationality ? `${name} (${driver.nationality})` : name;
  const when = span ? ` in ${plural(driver.seasons.length, "season", "seasons")}, ${span}` : "";
  const figs = careerFigures(driver.stats);
  const lead = figs ? `${who}: ${figs} in Formula 1${when}.` : `${who} in Formula 1${when}.`;
  return `${lead} Results season by season and the latest races.`;
}

export function constructorDescription(team: Schemas["ConstructorDetail"]): string {
  const span = yearSpan(team.seasons.map((s) => s.year));
  const who = team.nationality ? `${team.name} (${team.nationality})` : team.name;
  const when = span ? ` in ${plural(team.seasons.length, "season", "seasons")}, ${span}` : "";
  const figs = careerFigures(team.stats);
  const lead = figs ? `${who}: ${figs} in Formula 1${when}.` : `${who} in Formula 1${when}.`;
  return `${lead} Drivers and results season by season.`;
}

export function circuitDescription(circuit: Schemas["CircuitDetail"]): string {
  const place = [circuit.locality, circuit.country].filter(Boolean).join(", ");
  const head = place ? `${circuit.name} in ${place}` : circuit.name;
  const leaders = figures([leaderList(circuit.most_wins_drivers), leaderList(circuit.most_wins_teams)]);
  const most = leaders ? ` Most wins: ${leaders}.` : "";
  return `${head}: ${plural(circuit.gp_count, "Formula 1 Grand Prix", "Formula 1 Grands Prix")}.${most} Every winner and the lap record.`;
}

export function seasonDescription(season: Schemas["SeasonDetail"]): string {
  const rounds = season.rounds.filter((r) => !r.is_cancelled);
  const wins = new Map<string, number>();
  for (const r of rounds) {
    const name = r.winner?.driver.name;
    if (name) wins.set(name, (wins.get(name) ?? 0) + 1);
  }
  const best = Math.max(0, ...wins.values());
  const top = leaderList([...wins].filter(([, n]) => n === best).map(([name, n]) => ({ name, wins: n })));
  const first = rounds[0]?.name;
  const last = rounds[rounds.length - 1]?.name;
  const range = first && last && first !== last ? ` from the ${first} to the ${last}` : "";
  const most = top ? ` Most wins: ${top}.` : "";
  return `The ${season.year} Formula 1 season: ${plural(rounds.length, "round", "rounds")}${range}.${most} The winner of every round.`;
}

export function roundDescription(round: Schemas["RoundDetail"]): string {
  const place = [round.circuit.locality, round.circuit.country].filter(Boolean).join(", ");
  const where = place ? `${round.circuit.name}, ${place}` : round.circuit.name;
  const laps = round.scheduled_laps ? `, ${plural(round.scheduled_laps, "lap", "laps")}` : "";
  const kinds = new Set(round.sessions.map((s) => s.type));
  const parts = [kinds.has("RACE") && "race", kinds.has("SPRINT") && "sprint", kinds.has("Q") && "qualifying"].filter(
    (p): p is string => Boolean(p),
  );
  const what = parts.length ? `${figures(parts)} results` : "the weekend schedule";
  const detail = what.charAt(0).toUpperCase() + what.slice(1);
  return `${round.year} ${round.name}, round ${round.round}, at ${where}${laps}. ${detail}.`;
}
