import importlib

import pytest
from django.apps import apps

from apps.events.models import OutboxEvent
from apps.events.publisher import publish

rekey = importlib.import_module(
    "apps.notifications.migrations.0003_rekey_pending_email_retries"
).rekey_pending_retries


@pytest.mark.django_db
def test_pending_email_retries_move_off_the_round_key():
    legacy = publish("RaceResultEmailRetry", key="round:12", payload={"round_id": 12})
    done = publish("RaceResultEmailRetry", key="round:13", payload={"round_id": 13})
    OutboxEvent.objects.filter(pk=done.pk).update(status=OutboxEvent.Status.DONE)
    current = publish("RaceResultEmailRetry", key="round:14:email", payload={"round_id": 14})
    other = publish("PredictionsScored", key="round:12", payload={"round_id": 12})

    rekey(apps, None)

    keys = dict(OutboxEvent.objects.values_list("pk", "key"))
    assert keys[legacy.pk] == "round:12:email"
    assert keys[done.pk] == "round:13"
    assert keys[current.pk] == "round:14:email"
    assert keys[other.pk] == "round:12"
