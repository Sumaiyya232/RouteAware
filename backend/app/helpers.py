"""Shared SQL filter builders, route polyline loader, and envelope helpers."""

import csv
from functools import lru_cache
from typing import Any

from fastapi import HTTPException

from .db import PROJECT_ROOT

ALLOWED_SEASONS = {"Winter", "Spring", "Summer", "Autumn"}


def ok_envelope(
    data: Any,
    *,
    filters: dict[str, Any] | None = None,
    count: int | None = None,
    period: dict[str, str | None] | None = None,
    source_note: str | None = None,
    extra_meta: dict[str, Any] | None = None,
) -> dict[str, Any]:
    meta: dict[str, Any] = {}
    if filters is not None:
        meta["filters"] = {k: v for k, v in filters.items() if v is not None}
    if count is not None:
        meta["count"] = count
    if period is not None:
        meta["period"] = period
    if source_note is not None:
        meta["sourceNote"] = source_note
    if extra_meta:
        meta.update(extra_meta)
    return {"data": data, "meta": meta}


def validate_season(season: str | None) -> str | None:
    if season is None or season.strip() == "":
        return None
    s = season.strip().capitalize()
    if s not in ALLOWED_SEASONS:
        raise HTTPException(
            status_code=400,
            detail={
                "code": "INVALID_SEASON",
                "message": f"Invalid season '{season}'. Must be one of Winter, Spring, Summer, Autumn.",
            },
        )
    return s


def build_weather_where(
    *,
    route: str | None = None,
    location: str | None = None,
    year: int | None = None,
    month: int | None = None,
    season: str | None = None,
) -> tuple[str, tuple[Any, ...]]:
    clauses = ["1=1"]
    params: list[Any] = []
    if route:
        clauses.append(
            "l.location_name IN ("
            "SELECT origin_name FROM DimRoute WHERE route_id = %s "
            "UNION SELECT destination_name FROM DimRoute WHERE route_id = %s)"
        )
        params.extend([route, route])
    if location:
        clauses.append("w.location_id = %s")
        params.append(location)
    if year is not None:
        clauses.append("d.year = %s")
        params.append(year)
    if month is not None:
        clauses.append("d.month = %s")
        params.append(month)
    if season:
        clauses.append("d.season = %s")
        params.append(season)
    return " AND ".join(clauses), tuple(params)


def build_disruption_where(
    *,
    route: str | None = None,
    location: str | None = None,
    year: int | None = None,
    month: int | None = None,
    season: str | None = None,
    disruption_type: str | None = None,
) -> tuple[str, tuple[Any, ...]]:
    clauses = ["1=1"]
    params: list[Any] = []
    if route:
        clauses.append("f.route_id = %s")
        params.append(route)
    if location:
        clauses.append("f.location_id = %s")
        params.append(location)
    if year is not None:
        clauses.append("d.year = %s")
        params.append(year)
    if month is not None:
        clauses.append("d.month = %s")
        params.append(month)
    if season:
        clauses.append("d.season = %s")
        params.append(season)
    if disruption_type:
        clauses.append("dt.disruption_type = %s")
        params.append(disruption_type)
    return " AND ".join(clauses), tuple(params)


@lru_cache(maxsize=1)
def load_route_polylines() -> dict[str, str]:
    """Read-only lookup of OpenRouteService encoded polylines from staging/cleaned/routes_clean.csv."""
    csv_path = PROJECT_ROOT / "staging" / "cleaned" / "routes_clean.csv"
    if not csv_path.exists():
        return {}
    mapping: dict[str, str] = {}
    with csv_path.open("r", encoding="utf-8", newline="") as f:
        reader = csv.DictReader(f)
        for row in reader:
            rid = (row.get("route_id") or "").strip()
            geom = (row.get("geometry") or "").strip()
            if rid and geom:
                mapping[rid] = geom
    return mapping
