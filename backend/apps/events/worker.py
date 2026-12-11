import logging
from datetime import timedelta

from django.db import transaction
from django.db.models import Exists, OuterRef, Q
from django.utils import timezone

from . import registry
from .models import OutboxEvent

logger = logging.getLogger(__name__)

MAX_ATTEMPTS = 8
BASE_BACKOFF_SECONDS = 5
# A claimed event belongs to one worker until its lease runs out. The worker extends the lease
# after every handler; if the worker dies, another one picks the event up when the lease ends.
LEASE = timedelta(minutes=5)


def backoff(attempts: int) -> timedelta:
    return timedelta(seconds=BASE_BACKOFF_SECONDS * 2 ** (attempts - 1))


def process_batch(limit: int = 20) -> int:
    """Deliver up to ``limit`` due events, one at a time. Returns how many were claimed."""
    handled = 0
    while handled < limit:
        event = _claim()
        if event is None:
            break
        handled += 1
        _deliver(event)
    return handled


def _claim() -> OutboxEvent | None:
    """Lease the oldest due event, in a short transaction of its own.

    SELECT ... FOR UPDATE SKIP LOCKED lets several workers claim side by side. Events with the
    same key run in id order: an earlier PENDING event of the key (in progress, waiting for a
    retry or scheduled for later) holds the later ones back. A DEAD event does not; it waits
    for a person in the admin while the key moves on.
    """
    now = timezone.now()
    earlier_unfinished = OutboxEvent.objects.filter(
        key=OuterRef("key"), id__lt=OuterRef("id"), status=OutboxEvent.Status.PENDING
    )
    with transaction.atomic():
        event = (
            OutboxEvent.objects.select_for_update(skip_locked=True)
            .filter(status=OutboxEvent.Status.PENDING, available_at__lte=now)
            .filter(Q(key="") | ~Exists(earlier_unfinished))
            .order_by("id")
            .first()
        )
        if event is None:
            return None
        event.available_at = now + LEASE
        event.save(update_fields=["available_at"])
    return event


def _handler_ids(event_type: str) -> list[tuple[str, registry.Handler]]:
    """Stable ids for the handlers of an event type (a repeated name gets a #n suffix)."""
    seen: dict[str, int] = {}
    out = []
    for handler in registry.handlers_for(event_type):
        base = f"{handler.__module__}.{handler.__qualname__}"
        seen[base] = seen.get(base, 0) + 1
        out.append((base if seen[base] == 1 else f"{base}#{seen[base]}", handler))
    return out


def _deliver(event: OutboxEvent) -> None:
    """Run every handler that has not succeeded yet. One failing handler never re-runs the
    others, and never stops them: they are independent consumers of the same fact."""
    errors: list[str] = []
    for handler_id, handler in _handler_ids(event.type):
        if handler_id in event.delivered:
            continue
        try:
            _run(event, handler_id, handler)
        except Exception as exc:
            errors.append(f"{handler_id}: {type(exc).__name__}: {exc}")
            logger.exception("Handler %s failed for %s", handler_id, event)
    _finish(event, errors)


def _run(event: OutboxEvent, handler_id: str, handler: registry.Handler) -> None:
    """Run one handler and record it as delivered.

    A transactional handler commits its writes together with the delivered marker, so a crash
    either keeps both or neither. Holding the event's row lock meanwhile keeps a second worker
    out even if the lease runs out during a slow handler.
    """
    if registry.runs_in_transaction(handler):
        with transaction.atomic():
            row = OutboxEvent.objects.select_for_update().get(pk=event.pk)
            if handler_id not in row.delivered:
                handler(event)
                _mark_delivered(row, handler_id)
        return
    # A worker that took the event over after an expired lease may have finished this handler.
    if handler_id in OutboxEvent.objects.values_list("delivered", flat=True).get(pk=event.pk):
        return
    handler(event)
    with transaction.atomic():
        _mark_delivered(OutboxEvent.objects.select_for_update().get(pk=event.pk), handler_id)


def _mark_delivered(row: OutboxEvent, handler_id: str) -> None:
    if handler_id not in row.delivered:
        row.delivered = [*row.delivered, handler_id]
    row.available_at = timezone.now() + LEASE
    row.save(update_fields=["delivered", "available_at"])


def _finish(event: OutboxEvent, errors: list[str]) -> None:
    with transaction.atomic():
        row = OutboxEvent.objects.select_for_update().get(pk=event.pk)
        if row.status != OutboxEvent.Status.PENDING:
            # Another worker took over after this one's lease ran out and already settled it.
            return
        if errors:
            row.attempts += 1
            row.last_error = "; ".join(errors)
            if row.attempts >= MAX_ATTEMPTS:
                row.status = OutboxEvent.Status.DEAD
            else:
                row.available_at = timezone.now() + backoff(row.attempts)
            row.save(update_fields=["attempts", "last_error", "status", "available_at"])
        else:
            row.status = OutboxEvent.Status.DONE
            row.processed_at = timezone.now()
            row.save(update_fields=["status", "processed_at"])
