import threading
from datetime import timedelta

import pytest
from django.db import connection, transaction
from django.utils import timezone

from apps.events import registry, worker
from apps.events.models import OutboxEvent
from apps.events.publisher import publish
from apps.events.worker import MAX_ATTEMPTS, process_batch


class WorkerCrash(BaseException):
    """Stands in for the worker process dying (OOM kill, power cut): nothing catches it."""


@pytest.fixture(autouse=True)
def clean_registry():
    registry.clear()
    yield
    registry.clear()


@pytest.mark.django_db(transaction=True)
def test_publish_outside_a_transaction_is_rejected():
    with pytest.raises(RuntimeError, match="transaction"):
        publish("Ping")
    assert OutboxEvent.objects.count() == 0


@pytest.mark.django_db
def test_publish_inside_a_transaction_records_a_pending_event():
    event = publish("Ping", key="k", payload={"id": 1})
    assert event.status == OutboxEvent.Status.PENDING


@pytest.mark.django_db
def test_rolled_back_transaction_leaves_no_event():
    def publish_then_fail():
        with transaction.atomic():
            publish("Ping")
            raise RuntimeError("boom")

    with pytest.raises(RuntimeError, match="boom"):
        publish_then_fail()
    assert OutboxEvent.objects.count() == 0


@pytest.mark.django_db
def test_worker_delivers_event_to_subscribers():
    seen = []
    registry.subscribe("Ping")(lambda e: seen.append(e.payload["id"]))
    publish("Ping", payload={"id": 7})

    assert process_batch() == 1

    assert seen == [7]
    event = OutboxEvent.objects.get()
    assert event.status == OutboxEvent.Status.DONE
    assert event.processed_at is not None


@pytest.mark.django_db
def test_delivering_the_same_event_twice_is_safe_for_idempotent_handlers():
    """At-least-once delivery: a re-delivered event must not change the outcome."""
    state = {"points": 0}

    def recompute(_event):
        state["points"] = 25  # "recompute for this session", not "add 25"

    registry.subscribe("SessionResultsFinalized")(recompute)
    publish("SessionResultsFinalized", key="session:1")
    process_batch()
    publish("SessionResultsFinalized", key="session:1")  # correction after the race
    process_batch()

    assert state["points"] == 25


@pytest.mark.django_db
@pytest.mark.queryguard_ignore(kind="repeated-statement")  # the test drives one batch per attempt
def test_failing_handler_is_retried_with_backoff_then_goes_dead():
    def always_fails(_event):
        raise ValueError("nope")

    registry.subscribe("Ping")(always_fails)
    event = publish("Ping")

    for attempt in range(1, MAX_ATTEMPTS + 1):
        OutboxEvent.objects.filter(pk=event.pk).update(available_at=timezone.now())
        process_batch()
        event.refresh_from_db()
        assert event.attempts == attempt

    assert event.status == OutboxEvent.Status.DEAD
    assert "ValueError: nope" in event.last_error


@pytest.mark.django_db
def test_failed_event_is_not_due_until_backoff_elapses():
    registry.subscribe("Ping")(lambda e: 1 / 0)
    event = publish("Ping")
    process_batch()
    event.refresh_from_db()
    assert event.available_at > timezone.now() + timedelta(seconds=1)
    assert process_batch() == 0


@pytest.mark.django_db
def test_events_with_the_same_key_wait_for_an_earlier_failure():
    delivered = []

    def handler(event):
        if event.payload["n"] == 1:
            raise ValueError("first fails")
        delivered.append(event.payload["n"])

    registry.subscribe("Step")(handler)
    publish("Step", key="session:1", payload={"n": 1})
    publish("Step", key="session:1", payload={"n": 2})
    publish("Step", key="session:2", payload={"n": 3})

    process_batch()

    assert delivered == [3]  # same-key successor is held back, other keys proceed


@pytest.mark.django_db
def test_future_events_are_not_delivered_early():
    registry.subscribe("Later")(lambda e: pytest.fail("delivered too early"))
    publish("Later", available_at=timezone.now() + timedelta(hours=1))
    assert process_batch() == 0


@pytest.mark.django_db
def test_retry_runs_only_the_handlers_that_failed():
    calls = {"good": 0, "flaky": 0}

    def good(_event):
        calls["good"] += 1

    def flaky(_event):
        calls["flaky"] += 1
        if calls["flaky"] == 1:
            raise ValueError("first time fails")

    registry.subscribe("Ping")(good)
    registry.subscribe("Ping")(flaky)
    event = publish("Ping")

    process_batch()
    event.refresh_from_db()
    assert (calls, event.status, len(event.delivered)) == (
        {"good": 1, "flaky": 1},
        OutboxEvent.Status.PENDING,
        1,
    )

    OutboxEvent.objects.filter(pk=event.pk).update(available_at=timezone.now())
    process_batch()
    event.refresh_from_db()

    assert calls == {"good": 1, "flaky": 2}  # the good handler was NOT run again
    assert event.status == OutboxEvent.Status.DONE


@pytest.mark.django_db
def test_a_failing_handler_does_not_stop_the_others():
    seen = []
    registry.subscribe("Ping")(lambda e: 1 / 0)
    registry.subscribe("Ping")(lambda e: seen.append("second"))
    publish("Ping")

    process_batch()

    assert seen == ["second"]


@pytest.mark.django_db
def test_two_lambdas_on_one_event_are_tracked_separately():
    seen = []
    registry.subscribe("Ping")(lambda e: seen.append("a"))
    registry.subscribe("Ping")(lambda e: seen.append("b"))
    publish("Ping")

    process_batch()

    assert sorted(seen) == ["a", "b"]


@pytest.mark.django_db
def test_a_later_event_with_the_same_key_waits_across_batches():
    delivered = []
    failures = {"left": 1}

    def handler(event):
        if event.payload["n"] == 1 and failures["left"]:
            failures["left"] -= 1
            raise ValueError("first fails once")
        delivered.append(event.payload["n"])

    registry.subscribe("Step")(handler)
    first = publish("Step", key="session:1", payload={"n": 1})
    publish("Step", key="session:1", payload={"n": 2})

    process_batch()  # 1 fails and backs off
    process_batch()  # a new batch must still hold 2 back
    assert delivered == []

    OutboxEvent.objects.filter(pk=first.pk).update(available_at=timezone.now())
    process_batch()
    assert delivered == [1, 2]


@pytest.mark.django_db
def test_a_dead_event_does_not_block_later_events_with_its_key():
    delivered = []
    registry.subscribe("Step")(lambda e: delivered.append(e.payload["n"]))
    dead = publish("Step", key="session:1", payload={"n": 1})
    OutboxEvent.objects.filter(pk=dead.pk).update(status=OutboxEvent.Status.DEAD)
    publish("Step", key="session:1", payload={"n": 2})

    process_batch()

    assert delivered == [2]


@pytest.mark.django_db(transaction=True)
def test_a_second_worker_does_not_overtake_an_event_still_in_progress():
    delivered = []
    started, release = threading.Event(), threading.Event()

    def handler(event):
        if event.payload["n"] == 1:
            started.set()
            assert release.wait(timeout=10)
        delivered.append(event.payload["n"])

    registry.subscribe("Step")(handler)
    with transaction.atomic():
        publish("Step", key="session:1", payload={"n": 1})
        publish("Step", key="session:1", payload={"n": 2})
        publish("Step", key="session:2", payload={"n": 3})

    def first_worker():
        try:
            process_batch(limit=1)
        finally:
            connection.close()

    thread = threading.Thread(target=first_worker)
    thread.start()
    try:
        assert started.wait(timeout=10)
        process_batch()  # the second worker, while event 1 is still being handled
        assert delivered == [3]
    finally:
        release.set()
        thread.join(timeout=10)

    process_batch()
    assert delivered == [3, 1, 2]


@pytest.mark.django_db(transaction=True)
def test_a_crash_keeps_handlers_that_already_committed():
    calls = {"publisher": 0, "crashes": 0}

    def publisher(_event):
        calls["publisher"] += 1
        publish("Pong")  # a database write that must commit with the delivered marker

    def crashes_once(_event):
        calls["crashes"] += 1
        if calls["crashes"] == 1:
            raise WorkerCrash

    registry.subscribe("Ping")(publisher)
    registry.subscribe("Ping")(crashes_once)
    with transaction.atomic():
        event = publish("Ping")

    with pytest.raises(WorkerCrash):
        process_batch()

    event.refresh_from_db()
    assert event.status == OutboxEvent.Status.PENDING
    assert len(event.delivered) == 1
    assert OutboxEvent.objects.filter(type="Pong").count() == 1

    OutboxEvent.objects.filter(pk=event.pk).update(available_at=timezone.now())
    process_batch()

    event.refresh_from_db()
    assert event.status == OutboxEvent.Status.DONE
    assert calls == {"publisher": 1, "crashes": 2}
    assert OutboxEvent.objects.filter(type="Pong").count() == 1


@pytest.mark.django_db(transaction=True)
def test_a_crashed_event_waits_for_its_lease_to_run_out():
    def crashes(_event):
        raise WorkerCrash

    registry.subscribe("Ping")(crashes)
    with transaction.atomic():
        event = publish("Ping")

    with pytest.raises(WorkerCrash):
        process_batch()

    event.refresh_from_db()
    assert event.available_at > timezone.now() + worker.LEASE - timedelta(seconds=30)
    assert process_batch() == 0  # another worker leaves it alone until the lease runs out


@pytest.mark.django_db(transaction=True)
def test_a_worker_that_lost_its_lease_leaves_a_settled_event_alone():
    def fails(_event):
        raise RuntimeError("SMTP down")

    registry.subscribe("Ping")(fails)
    with transaction.atomic():
        publish("Ping")
    stale = worker._claim()
    assert stale is not None
    # Meanwhile the lease ran out and another worker delivered the event.
    OutboxEvent.objects.filter(pk=stale.pk).update(
        status=OutboxEvent.Status.DONE, processed_at=timezone.now()
    )

    worker._deliver(stale)

    stale.refresh_from_db()
    assert stale.status == OutboxEvent.Status.DONE
    assert stale.attempts == 0
    assert stale.last_error == ""


@pytest.mark.django_db(transaction=True)
def test_a_self_committing_handler_is_not_run_again_once_delivered():
    calls = []
    registry.subscribe("Ping", atomic=False)(lambda event: calls.append(event.pk))
    with transaction.atomic():
        publish("Ping")
    stale = worker._claim()
    assert stale is not None
    # Another worker ran the handler after this one's lease ran out.
    [(handler_id, _)] = worker._handler_ids("Ping")
    OutboxEvent.objects.filter(pk=stale.pk).update(delivered=[handler_id])

    worker._deliver(stale)

    assert calls == []
    stale.refresh_from_db()
    assert stale.status == OutboxEvent.Status.DONE
