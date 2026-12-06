import subprocess
import sys
from pathlib import Path

import pytest
from django.conf import settings
from django.core.cache import cache
from django.db import connection

from config import settings as settings_module

BACKEND = Path(__file__).resolve().parent.parent


def test_without_a_cache_url_the_cache_lives_in_postgresql():
    """Throttle counters must be shared by all gunicorn workers, so no per-process cache."""
    assert settings_module.cache_settings("")["default"]["BACKEND"] == (
        "django.core.cache.backends.db.DatabaseCache"
    )


def test_a_cache_url_selects_redis():
    config = settings_module.cache_settings("redis://localhost:6379/0")["default"]
    assert config["BACKEND"] == "django_redis.cache.RedisCache"
    assert config["LOCATION"] == "redis://localhost:6379/0"


@pytest.mark.django_db(transaction=True)
def test_a_value_cached_by_another_process_is_visible_here():
    if settings.CACHES["default"]["BACKEND"] != "django.core.cache.backends.db.DatabaseCache":
        pytest.skip("runs against the default database cache only")
    db = connection.settings_dict
    url = f"postgres://{db['USER']}:{db['PASSWORD']}@{db['HOST']}:{db['PORT']}/{db['NAME']}"
    subprocess.run(
        [
            sys.executable,
            "manage.py",
            "shell",
            "-c",
            "from django.core.cache import cache; cache.set('throttle_probe', 3, 60)",
        ],
        cwd=BACKEND,
        env={"DATABASE_URL": url, "PATH": "/usr/bin:/bin"},
        check=True,
        timeout=60,
    )
    assert cache.get("throttle_probe") == 3
