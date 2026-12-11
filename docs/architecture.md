# Architecture

Undercut is a **modular monolith**: one Django application split into modules with explicit
boundaries, which talk to each other through public functions and **events**, never through
each other's models. Import rules are enforced in CI (`import-linter`).

## Containers

```mermaid
flowchart LR
    browser([Browser]) --> proxy[Reverse proxy<br/>one origin]
    proxy -->|/ pages| web[Next.js server<br/>SSR + page cache]
    proxy -->|/api, /admin| api[Django + DRF<br/>gunicorn]
    web -->|server-side fetch| api
    api --> db[(PostgreSQL)]
    worker[Outbox worker] --> db
    scheduler[Scheduler] --> db
    worker -->|purge cache tags| web
    worker -->|poll after sessions| jolpica[(Jolpica-F1 API)]
    worker -->|backfill| openf1[(OpenF1 API)]
```

`api`, `worker` and `scheduler` run the same code base; they differ only in the command they
start (`gunicorn`, `run_outbox_worker`, `run_scheduler`).

## Modules

| Module | Owns | Talks to others through |
|---|---|---|
| `catalog` | seasons, rounds, sessions, drivers, constructors, results, public read API | `selectors`, `lookups`, `references`, `scheduling` |
| `ingestion` | Jolpica dump and API import, OpenF1 import, `SyncRun`, driver number map | calls other modules' `services`; publishes events |
| `standings` | championship tables per round, progression series | `services`, `selectors` |
| `analytics` | laps, stints, pit stops, position and interval samples, replay | `selectors`, replay API |
| `accounts` | users, favourites, export, deletion, demo user (allauth headless, sessions) | export-provider registry, `user_deleted` event |
| `predictions` | picks, scoring, leaderboards, private leagues | scores on `SessionResultsFinalized` |
| `notifications` | e-mail preferences, one-click unsubscribe, post-race e-mail | reacts to `PredictionsScored` |
| `webcache` | purges the frontend page cache | reacts to data events |
| `events` | transactional outbox, worker, scheduler | the only shared infrastructure |

## Event flow after a race

```mermaid
sequenceDiagram
    participant S as Scheduler
    participant O as Outbox (PostgreSQL)
    participant W as Worker
    participant J as Jolpica API
    S->>O: SessionResultsDue (hourly after the session ends)
    W->>O: claim one event with a lease (SKIP LOCKED)
    W->>J: results, then standings
    W->>O: SessionResultsFinalized, StandingsUpdated (same transaction as the data)
    W->>O: claim events
    Note over W: predictions scores the round, then PredictionsScored
    Note over W: webcache purges the affected Next.js cache tags
    Note over W: notifications sends the post-race e-mail (deduplicated per user and round)
```

Every event is written **in the same transaction as the data change** that caused it, so a
fact is never recorded without its event, or the other way round. Delivery is at-least-once
and tracked **per handler**: a retry re-runs only the handlers that failed, and every handler
is idempotent ("recompute for this session", never "apply this delta"). See
[events.md](events.md) for the catalog and [ADR 003](adr/003-transactional-outbox.md).

How the worker takes an event:

- It claims one due event at a time in a short transaction and leases it for five minutes
  (`available_at` moves forward). A worker that dies mid-event gives the event back when the
  lease runs out.
- Each handler runs in its own transaction, which also records the handler as delivered. A crash
  keeps the handlers that finished and rolls back only the one that was running.
- Events with the same key run in id order across batches and workers: the claim skips an event
  while an earlier event of its key is still `pending` (in progress, waiting for a retry or
  scheduled for later). A `dead` event does not hold its key back. It stays in the admin and
  `check_pipeline` reports it.
- Side effects a rollback cannot undo are the handler's job. The post-race e-mail runs outside
  the outbox transaction and commits one `SentEmail` marker per recipient right after sending, so
  a crash between the SMTP hand-off and that commit mails one user twice. That is the only
  duplicate it allows. Cache purges and source fetches are safe to repeat.

## Data

- History from 1950 comes from the free Jolpica CSV dump (about 30 s for the whole history),
  current results from the Jolpica API (rate-limited client, 80% of the published limits).
- Race analytics from 2023 come from OpenF1 (laps, stints, pit stops, positions, intervals,
  weather, race control), stored in milliseconds in plain PostgreSQL tables.
- Championship tables are **imported, not recomputed**: history has rules a points table cannot
  express (dropped scores, shared drives, exclusions). Our own computation is only used for
  validation and for the title-chances calculator.
- A result stores the constructor **on race day**, so a driver transfer never rewrites history.

## Frontend caching

Catalog pages are rendered on the server and cached with tags (`drivers`, `season:2024`,
`round:2024-5`, ...). The `webcache` handler purges exactly the tags a data change affects via
`POST /_internal/revalidate` (shared secret, not exposed publicly). Per-user pages (account,
predictions) are never cached and are fetched client-side.
