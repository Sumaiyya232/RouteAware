"""Database connection pool, retry logic, and short TTL cache for read-only historical queries."""

import os
import threading
import time
from datetime import date, datetime
from decimal import Decimal
from functools import lru_cache
from pathlib import Path
from typing import Any

import mysql.connector
from mysql.connector import pooling
from dotenv import load_dotenv

BACKEND_DIR = Path(__file__).resolve().parent.parent
PROJECT_ROOT = BACKEND_DIR.parent

load_dotenv(BACKEND_DIR / ".env")

_CACHE_TTL_SECONDS = 300.0  # 5 minutes — warehouse data is historical/static
_query_cache: dict[tuple[str, tuple[Any, ...]], tuple[float, list[dict[str, Any]]]] = {}
_cache_lock = threading.Lock()
_pool_lock = threading.Lock()


class DatabaseError(Exception):
    """Raised when the warehouse database cannot be reached or queried."""


@lru_cache(maxsize=1)
def get_pool() -> pooling.MySQLConnectionPool:
    ssl_ca = (os.getenv("DB_SSL_CA") or "").strip()
    config: dict[str, Any] = {
        "host": os.getenv("DB_HOST", "127.0.0.1"),
        "port": int(os.getenv("DB_PORT", "3306")),
        "user": os.getenv("DB_USER", "root"),
        "password": os.getenv("DB_PASSWORD", ""),
        "database": os.getenv("DB_DATABASE", "routeaware"),
        "pool_name": "routeaware_pool",
        "pool_size": 8,
        "pool_reset_session": False,
        "connection_timeout": 15,
    }
    if ssl_ca:
        if ssl_ca.lower() == "auto":
            import certifi
            config["ssl_ca"] = certifi.where()
        else:
            config["ssl_ca"] = ssl_ca
        config["ssl_verify_cert"] = True
    try:
        return pooling.MySQLConnectionPool(**config)
    except mysql.connector.Error as exc:
        raise DatabaseError(f"Failed to initialize MySQL connection pool: {exc}") from exc


def _acquire_connection():
    """Acquire a connection from the pool, briefly retrying if all slots are busy."""
    last_exc: Exception | None = None
    for attempt in range(12):
        try:
            with _pool_lock:
                return get_pool().get_connection()
        except mysql.connector.errors.PoolError as exc:
            last_exc = exc
            time.sleep(0.25 * (attempt + 1))
        except mysql.connector.Error as exc:
            raise DatabaseError(f"Database connection unavailable: {exc}") from exc
    raise DatabaseError(f"Database pool busy after retries: {last_exc}")


def fetch_all(sql: str, params: tuple[Any, ...] = ()) -> list[dict[str, Any]]:
    cache_key = (sql, params)
    now = time.monotonic()
    with _cache_lock:
        cached = _query_cache.get(cache_key)
        if cached and now - cached[0] < _CACHE_TTL_SECONDS:
            return [dict(row) for row in cached[1]]

    conn = _acquire_connection()
    cursor = conn.cursor(dictionary=True)
    try:
        cursor.execute(sql, params)
        rows = _normalize_rows(cursor.fetchall())
    except mysql.connector.Error as exc:
        # Handle stale/dropped cloud connections once transparently
        try:
            conn.reconnect(attempts=2, delay=0.5)
            cursor = conn.cursor(dictionary=True)
            cursor.execute(sql, params)
            rows = _normalize_rows(cursor.fetchall())
        except mysql.connector.Error as retry_exc:
            raise DatabaseError(f"Database query error: {retry_exc}") from exc
    finally:
        try:
            cursor.close()
        except Exception:
            pass
        try:
            conn.close()
        except Exception:
            pass

    with _cache_lock:
        _query_cache[cache_key] = (time.monotonic(), rows)
    return [dict(row) for row in rows]


def fetch_one(sql: str, params: tuple[Any, ...] = ()) -> dict[str, Any] | None:
    rows = fetch_all(sql, params)
    return rows[0] if rows else None


def _normalize_rows(rows: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Convert Decimal/date objects cleanly for JSON serialization."""
    out: list[dict[str, Any]] = []
    for row in rows:
        clean: dict[str, Any] = {}
        for k, v in row.items():
            if isinstance(v, Decimal):
                clean[k] = float(v)
            elif isinstance(v, (date, datetime)):
                clean[k] = v.isoformat()
            else:
                clean[k] = v
        out.append(clean)
    return out
