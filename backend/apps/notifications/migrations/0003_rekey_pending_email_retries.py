from django.db import migrations
from django.db.models import F, Value
from django.db.models.functions import Concat


def rekey_pending_retries(apps, schema_editor):
    """Pending e-mail retries published under the round's key would hold back the round's newer
    events until they fire; retries now use a key of their own."""
    OutboxEvent = apps.get_model("events", "OutboxEvent")
    OutboxEvent.objects.filter(
        type="RaceResultEmailRetry", status="pending", key__regex=r"^round:\d+$"
    ).update(key=Concat(F("key"), Value(":email")))


class Migration(migrations.Migration):
    dependencies = [
        ("notifications", "0002_sentemail"),
        ("events", "0003_outbox_delivered_handlers"),
    ]

    operations = [migrations.RunPython(rekey_pending_retries, migrations.RunPython.noop)]
