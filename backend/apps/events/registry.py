"""Handler registry: modules subscribe to event types without importing each other."""

from collections import defaultdict
from collections.abc import Callable
from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from .models import OutboxEvent

Handler = Callable[["OutboxEvent"], None]

_handlers: dict[str, list[Handler]] = defaultdict(list)
_self_committing: set[Handler] = set()


def subscribe(event_type: str, *, atomic: bool = True) -> Callable[[Handler], Handler]:
    """Register a handler. Handlers are delivered at-least-once, so they MUST be idempotent.

    By default the worker runs a handler in its own transaction and records it as delivered in
    that same transaction. ``atomic=False`` is for a handler with side effects a rollback cannot
    undo (sending e-mail): it runs outside a transaction and commits its own markers as it goes.
    """

    def decorator(func: Handler) -> Handler:
        if func not in _handlers[event_type]:
            _handlers[event_type].append(func)
        if not atomic:
            _self_committing.add(func)
        return func

    return decorator


def handlers_for(event_type: str) -> list[Handler]:
    return list(_handlers.get(event_type, []))


def runs_in_transaction(handler: Handler) -> bool:
    return handler not in _self_committing


def clear() -> None:
    """For tests."""
    _handlers.clear()
    _self_committing.clear()
