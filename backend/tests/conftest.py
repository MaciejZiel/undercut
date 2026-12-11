import pytest
from django.core.cache import cache
from django.core.management import call_command
from django.test import override_settings

from config.settings import cache_settings


@pytest.fixture(autouse=True, scope="session")
def _process_local_cache():
    """Tests keep the cache in memory, not in the PostgreSQL table production uses.

    With the table, the throttle and rate-limit counters would add their own queries to every
    request a query-count test measures, and a test without database access could not clear the
    cache. Tests that need the production cache ask for ``database_cache``.
    """
    with override_settings(
        CACHES={"default": {"BACKEND": "django.core.cache.backends.locmem.LocMemCache"}}
    ):
        yield


@pytest.fixture
def database_cache(db):
    """The cache production runs without Redis: a table in PostgreSQL, created here if missing."""
    with override_settings(CACHES=cache_settings("")):
        call_command("createcachetable", verbosity=0)
        cache.clear()
        yield cache
        cache.clear()
