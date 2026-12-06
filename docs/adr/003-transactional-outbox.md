# ADR 003: Event-driven modules with a transactional outbox

Status: accepted

## Context
After a race, several things must happen in order: store results, update standings, score
predictions, refresh cached pages, send e-mails. Sources are free volunteer-run APIs and SMTP,
so failures are normal. Direct calls between modules would couple them and make a failure in
one consumer cancel or silently skip the others.

## Decision
Modules publish **thin events** (identifiers and a version) into an `OutboxEvent` table in the
same database transaction as the change. A worker claims one due row at a time with `SELECT ...
FOR UPDATE SKIP LOCKED` and a five-minute lease, runs each subscribed handler in its own
transaction, and retries failures with exponential backoff (`dead` after 8 attempts). Delivery
is tracked per handler. A small scheduler turns time into
events (daily jobs and data-dependent jobs such as "results due one hour after a session").
No broker, no Celery: the outbox is itself the durable queue.

## Consequences
- At-least-once delivery: every handler is idempotent. Side effects outside the database (the
  post-race e-mail) are deduplicated with markers; a crash at the wrong moment can still repeat
  one of them.
- Ordering is guaranteed per `key` only (for example per session), across batches and workers.
  A `dead` event stops holding its key back, so one broken event does not freeze a session.
- Moving to a real broker later only replaces the transport; handlers do not change.
- Modules cannot import each other's models (enforced by `import-linter`).
