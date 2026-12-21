import { describe, expect, it } from "vitest";
import type { components } from "@/lib/api/client";
import {
  circuitDescription,
  constructorDescription,
  driverDescription,
  roundDescription,
  seasonDescription,
} from "./seo-descriptions";

type Schemas = components["schemas"];

// Figures as the API returned them on 2026-12-21; only the fields the descriptions read.
const stats = (s: Partial<Schemas["CareerStats"]>) =>
  ({ starts: 0, wins: 0, podiums: 0, poles: 0, fastest_laps: 0, points: 0, titles: 0, ...s }) as Schemas["CareerStats"];
const years = (...ys: number[]) => ys.map((year) => ({ year }));

describe("driverDescription", () => {
  it("names the career figures and the years", () => {
    const gasly = {
      given_name: "Pierre",
      family_name: "Gasly",
      nationality: "French",
      stats: stats({ starts: 201, wins: 1, podiums: 5, points: 513 }),
      seasons: years(2026, 2025, 2024, 2023, 2022, 2021, 2020, 2019, 2018, 2017),
    } as unknown as Schemas["DriverDetail"];
    expect(driverDescription(gasly)).toBe(
      "Pierre Gasly (French): 201 starts, 1 win, 5 podiums and 513 points in Formula 1 in 10 seasons, 2017–2026. Results season by season and the latest races.",
    );
  });

  it("leaves out figures it does not have", () => {
    const entrant = {
      given_name: "A",
      family_name: "Driver",
      nationality: null,
      stats: stats({ starts: null, wins: null, podiums: null, points: null, titles: null }),
      seasons: years(1952),
    } as unknown as Schemas["DriverDetail"];
    expect(driverDescription(entrant)).toBe("A Driver in Formula 1 in 1 season, 1952. Results season by season and the latest races.");
  });
});

describe("constructorDescription", () => {
  it("skips zero wins and podiums", () => {
    const aguri = {
      name: "Super Aguri",
      nationality: "Japanese",
      stats: stats({ starts: 39, points: 4 }),
      seasons: years(2008, 2007, 2006),
    } as unknown as Schemas["ConstructorDetail"];
    expect(constructorDescription(aguri)).toBe(
      "Super Aguri (Japanese): 39 starts and 4 points in Formula 1 in 3 seasons, 2006–2008. Drivers and results season by season.",
    );
  });
});

describe("circuitDescription", () => {
  it("names the place, the race count and the most successful driver and team", () => {
    const catalunya = {
      name: "Circuit de Barcelona-Catalunya",
      locality: "Barcelona",
      country: "Spain",
      gp_count: 36,
      most_wins_drivers: [{ name: "Lewis Hamilton", wins: 7 }],
      most_wins_teams: [{ name: "Ferrari", wins: 9 }],
    } as unknown as Schemas["CircuitDetail"];
    expect(circuitDescription(catalunya)).toBe(
      "Circuit de Barcelona-Catalunya in Barcelona, Spain: 36 Formula 1 Grands Prix. Most wins: Lewis Hamilton (7) and Ferrari (9). Every winner and the lap record.",
    );
  });
});

it("circuitDescription names drivers tied on most wins", () => {
  const circuit = {
    name: "Hungaroring",
    locality: "Budapest",
    country: "Hungary",
    gp_count: 40,
    most_wins_drivers: [{ name: "Lewis Hamilton", wins: 8 }, { name: "Another Driver", wins: 8 }],
    most_wins_teams: [],
  } as unknown as Schemas["CircuitDetail"];
  expect(circuitDescription(circuit)).toBe(
    "Hungaroring in Budapest, Hungary: 40 Formula 1 Grands Prix. Most wins: Lewis Hamilton and Another Driver (8). Every winner and the lap record.",
  );
});

describe("seasonDescription", () => {
  const round = (name: string, winner: string | null, is_cancelled = false) => ({
    name,
    is_cancelled,
    winner: winner ? { driver: { name: winner } } : null,
  });

  it("counts the rounds and names the driver with most wins", () => {
    const season = {
      year: 1984,
      rounds: [round("Brazilian Grand Prix", "Alain Prost"), round("Dutch Grand Prix", "Alain Prost"), round("Portuguese Grand Prix", "Niki Lauda")],
    } as unknown as Schemas["SeasonDetail"];
    expect(seasonDescription(season)).toBe(
      "The 1984 Formula 1 season: 3 rounds from the Brazilian Grand Prix to the Portuguese Grand Prix. Most wins: Alain Prost (2). The winner of every round.",
    );
  });

  it("names every driver tied on most wins", () => {
    const season = {
      year: 1989,
      rounds: [round("Brazilian Grand Prix", "Nigel Mansell"), round("San Marino Grand Prix", "Ayrton Senna"), round("Monaco Grand Prix", "Ayrton Senna"), round("Mexican Grand Prix", "Nigel Mansell")],
    } as unknown as Schemas["SeasonDetail"];
    expect(seasonDescription(season)).toContain("Most wins: Nigel Mansell and Ayrton Senna (2).");
  });

  it("ignores cancelled rounds and works before any race has a winner", () => {
    const season = {
      year: 2027,
      rounds: [round("Australian Grand Prix", null), round("Bahrain Grand Prix", null, true), round("Abu Dhabi Grand Prix", null)],
    } as unknown as Schemas["SeasonDetail"];
    expect(seasonDescription(season)).toBe(
      "The 2027 Formula 1 season: 2 rounds from the Australian Grand Prix to the Abu Dhabi Grand Prix. The winner of every round.",
    );
  });
});

describe("roundDescription", () => {
  it("lists only the sessions the round had", () => {
    const monaco = {
      year: 1991,
      round: 4,
      name: "Monaco Grand Prix",
      scheduled_laps: 78,
      circuit: { name: "Circuit de Monaco", locality: "Monte Carlo", country: "Monaco" },
      sessions: [{ type: "RACE" }],
    } as unknown as Schemas["RoundDetail"];
    expect(roundDescription(monaco)).toBe("1991 Monaco Grand Prix, round 4, at Circuit de Monaco, Monte Carlo, Monaco, 78 laps. Race results.");
  });

  it("names sprint and qualifying when they exist", () => {
    const sprint = {
      year: 2026,
      round: 6,
      name: "Miami Grand Prix",
      scheduled_laps: null,
      circuit: { name: "Miami International Autodrome", locality: "Miami", country: "USA" },
      sessions: [{ type: "SQ" }, { type: "SPRINT" }, { type: "Q" }, { type: "RACE" }],
    } as unknown as Schemas["RoundDetail"];
    expect(roundDescription(sprint)).toBe(
      "2026 Miami Grand Prix, round 6, at Miami International Autodrome, Miami, USA. Race, sprint and qualifying results.",
    );
  });
});
