# Undercut

[![CI](https://github.com/MaciejZiel/undercut/actions/workflows/ci.yml/badge.svg)](https://github.com/MaciejZiel/undercut/actions/workflows/ci.yml)
[![E2E](https://github.com/MaciejZiel/undercut/actions/workflows/e2e.yml/badge.svg)](https://github.com/MaciejZiel/undercut/actions/workflows/e2e.yml)
[![Audit](https://github.com/MaciejZiel/undercut/actions/workflows/audit.yml/badge.svg)](https://github.com/MaciejZiel/undercut/actions/workflows/audit.yml)

Formula 1 results and standings for every season since 1950, lap-by-lap analysis and a replay for
races from 2023 on, and a podium prediction game. The data updates itself after every session.

**Live: <https://undercut.maciejzielinski.dev>.** The login page has "Try the demo without
registering".

<p align="center">
  <img src="docs/assets/demo.gif" alt="Undercut race page: position chart, tyre strategy and the lap-by-lap replay of the 2025 British Grand Prix" width="860">
</p>

![Race weekend page: countdown, session times and the circuit](docs/img/home.png)

## How it works

```mermaid
flowchart LR
    browser([Browser]) --> proxy[nginx or Caddy<br/>one origin]
    proxy -->|pages| web[Next.js<br/>SSR + tagged cache]
    proxy -->|/api| api[Django + DRF]
    web --> api
    api --> db[(PostgreSQL<br/>data + outbox)]
    scheduler[Scheduler] -->|due events| db
    worker[Outbox worker] -->|claim, SKIP LOCKED| db
    worker -->|results, standings| jolpica[(Jolpica-F1)]
    worker -->|laps, stints, positions| openf1[(OpenF1)]
    worker -->|purge cache tags| web
```

One Django code base runs as three processes: the API, an outbox worker and a scheduler. There is
no message broker. The modules (`catalog`, `ingestion`, `standings`, `analytics`, `accounts`,
`predictions`, `notifications`, `webcache`) do not import each other's models; import-linter
checks that in CI. They talk through small public functions and events.

After a race the scheduler publishes `SessionResultsDue`. The worker fetches the results and, in
the same transaction as the data, publishes `SessionResultsFinalized`. Standings, prediction
scoring, the post-race e-mail and the frontend cache purge all hang off that event.

Events are delivered at least once. The worker leases one event at a time; each handler commits
its writes together with a "delivered" marker, so a retry runs only the handlers that failed.
Events that share a key run in order. The post-race e-mail keeps a marker per user and round, so a
crash can repeat at most the one message that was being sent.

Where to read more:

- [docs/architecture.md](docs/architecture.md), [ADRs](docs/adr), [event catalog](docs/events.md)
- outbox: [`apps/events/worker.py`](backend/apps/events/worker.py), [ADR 003](docs/adr/003-transactional-outbox.md)
- tests: [docs/testing.md](docs/testing.md). About 940 backend tests run on real PostgreSQL
  with a 90% coverage gate and an N+1 gate ([pytest-queryguard](docs/n-plus-one.md)); Playwright
  tests and a [load test](docs/performance.md) run against the Docker Compose stack in GitHub
  Actions.
- operations (health checks, alerts, backups with a restore test): [docs/operations.md](docs/operations.md)

Stack: Python 3.13, Django 6, DRF, django-allauth (session auth), PostgreSQL 16 or newer
(unaccent, trigram, `SKIP LOCKED`); Next.js App Router, TypeScript, Tailwind, TanStack Query,
ECharts.

![Lap-by-lap positions of the 2025 British Grand Prix with safety car periods](docs/img/race-positions.png)

![Replay of the 2024 Bahrain Grand Prix at 60x, laps 34 to 38: gaps, intervals and tyres change as the second pit stops play out](docs/img/replay.gif)

<sub>The replay GIF is recorded by Playwright against the Docker Compose stack in GitHub Actions ([`capture.yml`](.github/workflows/capture.yml)).</sub>

## Run it locally

Everything in Docker (PostgreSQL, Redis, Django, worker, scheduler, Next.js, Caddy):

```bash
cp .env.example .env
make up            # http://localhost:8080
```

Development with hot reload (needs Docker for PostgreSQL, `uv` and Node 24):

```bash
make db            # PostgreSQL only
make backend-dev   # API on :8000
make frontend-dev  # Next.js on :3000
```

Load the real history (about 30 seconds, from the free Jolpica dump, no account needed):

```bash
cd backend
uv run python manage.py migrate
uv run python manage.py import_history --download
```

Checks. The backend tests need PostgreSQL with the `unaccent` and `pg_trgm` extensions available,
for example from `make db`:

```bash
cd backend && uv run pytest tests/catalog -q
make lint && make typecheck
cd frontend && npm test
```

## Production

One home server, no Docker: PostgreSQL 18, gunicorn, the outbox worker, the scheduler and the
Next.js server run as plain processes under restart loops, behind nginx and a Cloudflare Tunnel.
There is no Redis; the cache that holds the rate-limit counters is a PostgreSQL table. Start
scripts and the deploy, update and rollback runbook are in [deploy/termux/](deploy/termux/README.md).

## Limitations

- Lap, tyre, pit stop and position data come from OpenF1, which starts in 2023. Older races have
  results and standings only.
- The replay plays stored data back. There is no live timing and no track map.
- One server, no failover. Backups are `pg_dump` files with a restore test.

## Data sources and attribution

Results and standings: [Jolpica-F1](https://github.com/jolpica/jolpica-f1) (CC BY-NC-SA 4.0).
Lap, stint, pit stop, position and weather data: [OpenF1](https://openf1.org). Both are
community projects used here for non-commercial purposes; any derived data dump must keep the
same terms. No official logos or driver photos are used. Unofficial fan project, not affiliated
with Formula One Group or the FIA. No ads, no payments.
