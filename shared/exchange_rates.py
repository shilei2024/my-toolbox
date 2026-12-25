"""Shared exchange-rate lookup with a small in-process cache."""
from __future__ import annotations

import time
from threading import Lock
from typing import Any

import requests


class ExchangeRateError(RuntimeError):
    def __init__(self, message: str, status_code: int = 502) -> None:
        super().__init__(message)
        self.status_code = status_code


def get_exchange_rate(app: Any, from_currency: str, to_currency: str) -> dict[str, Any]:
    """Return a rate result reusable by pages and domain services."""
    source = str(from_currency or "").upper().strip()
    target = str(to_currency or "").upper().strip()
    if len(source) != 3 or len(target) != 3 or not source.isalpha() or not target.isalpha():
        raise ExchangeRateError("Invalid currency code", 400)

    def calculate(rates: dict[str, float]) -> float | None:
        if source == target:
            return 1.0
        if source not in rates or target not in rates:
            return None
        return round(float(rates[target]) / float(rates[source]), 6)

    # Every pair uses the same USD snapshot. Publish it as a unit.
    cache = getattr(app, "_fx_cache", {})
    cached = True
    stale = False
    if not _fresh(cache):
        lock = app.extensions.setdefault("exchange_rate_lock", Lock())
        acquired = lock.acquire(timeout=5)
        try:
            cache = getattr(app, "_fx_cache", {})
            if not _fresh(cache):
                if acquired and time.monotonic() >= getattr(app, "_fx_retry_after", 0):
                    try:
                        cache = _fetch_snapshot()
                        app._fx_cache = cache
                        cached = False
                    except (requests.RequestException, ValueError, TypeError, KeyError, OverflowError, RuntimeError):
                        app._fx_retry_after = time.monotonic() + 5
                        app.logger.warning("Exchange rate refresh unavailable")
                if not cache.get("rates"):
                    raise ExchangeRateError("汇率获取失败，请稍后再试。")
                stale = cached
        finally:
            if acquired:
                lock.release()

    rate = calculate(cache["rates"])
    if rate is None:
        raise ExchangeRateError(f"不支持币种 {source}/{target}", 400)
    result = dict(rate=rate, from_cur=source, to_cur=target, updated=cache["updated"], cached=cached)
    if stale:
        result["stale"] = True
    return result


def _fresh(cache):
    return cache.get("rates") and time.time() - cache["ts"] < 600


def _fetch_snapshot():
    import math

    response = requests.get("https://open.er-api.com/v6/latest/USD", timeout=5)
    if response.status_code >= 400:
        raise ValueError("Upstream HTTP error")
    data = response.json()
    if not isinstance(data, dict) or data.get("result") != "success":
        raise ValueError("Invalid exchange rate snapshot")
    rates = data["rates"]
    if not isinstance(rates, dict) or not rates or not all(
        math.isfinite(float(value)) and float(value) > 0 for value in rates.values()
    ):
        raise ValueError("Invalid exchange rates")
    return dict(rates=rates, updated=data.get("time_last_update_utc", ""), ts=time.time())
