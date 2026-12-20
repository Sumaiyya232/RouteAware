from fastapi import APIRouter, Query
from ..db import fetch_all
from ..helpers import build_weather_where, ok_envelope, validate_season

router = APIRouter(prefix="/api/weather", tags=["weather"])


@router.get("/trends")
def get_weather_trends(
    route: str | None = Query(default=None, max_length=16),
    location: str | None = Query(default=None, max_length=16),
    year: int | None = Query(default=None, ge=1990, le=2100),
    month: int | None = Query(default=None, ge=1, le=12),
    season: str | None = Query(default=None, max_length=16),
    granularity: str = Query(default="month", pattern="^(month|year)$"),
    groupBy: str | None = Query(default=None, pattern="^location$"),
):
    valid_season = validate_season(season)
    where_sql, params = build_weather_where(
        route=route,
        location=location,
        year=year,
        month=month,
        season=valid_season,
    )

    select_cols = ["d.year"]
    group_cols = ["d.year"]
    order_cols = ["d.year"]

    if granularity == "month":
        select_cols.extend(["d.month", "d.month_name"])
        group_cols.extend(["d.month", "d.month_name"])
        order_cols.append("d.month")

    if groupBy == "location":
        select_cols.extend(["l.location_id", "l.location_name"])
        group_cols.extend(["l.location_id", "l.location_name"])
        order_cols.append("l.location_id")

    rows = fetch_all(
        f"""
        SELECT {', '.join(select_cols)},
               COUNT(*) AS record_count,
               ROUND(AVG((w.temperature_max + w.temperature_min) / 2), 2) AS avg_temp_c,
               ROUND(AVG(w.temperature_max), 2) AS avg_temp_max_c,
               ROUND(AVG(w.temperature_min), 2) AS avg_temp_min_c,
               ROUND(SUM(w.precipitation_mm), 2) AS total_precipitation_mm,
               ROUND(AVG(w.precipitation_mm), 2) AS avg_precipitation_mm,
               ROUND(SUM(w.snowfall_cm), 2) AS total_snowfall_cm,
               COALESCE(SUM(CASE WHEN w.snowfall_cm > 0 THEN 1 ELSE 0 END), 0) AS snowfall_days,
               ROUND(AVG(w.wind_speed_max_kmh), 2) AS avg_wind_max_kmh,
               MAX(w.wind_speed_max_kmh) AS peak_wind_max_kmh
        FROM FactWeatherDaily w
        JOIN DimDate d ON w.date_id = d.date_id
        JOIN DimLocation l ON w.location_id = l.location_id
        WHERE {where_sql}
        GROUP BY {', '.join(group_cols)}
        ORDER BY {', '.join(order_cols)}
        """,
        params,
    )

    total_records = 0
    for r in rows:
        r["year"] = int(r["year"])
        if "month" in r and r["month"] is not None:
            r["month"] = int(r["month"])
        r["record_count"] = int(r["record_count"] or 0)
        r["snowfall_days"] = int(r["snowfall_days"] or 0)
        total_records += r["record_count"]

    return ok_envelope(
        rows,
        filters={
            "route": route,
            "location": location,
            "year": year,
            "month": month,
            "season": valid_season,
            "granularity": granularity,
            "groupBy": groupBy,
        },
        count=total_records,
        source_note="Aggregated from FactWeatherDaily (Open-Meteo Historical Archive)",
    )


@router.get("/seasonal")
def get_weather_seasonal(
    route: str | None = Query(default=None, max_length=16),
    location: str | None = Query(default=None, max_length=16),
    year: int | None = Query(default=None, ge=1990, le=2100),
    groupBy: str | None = Query(default=None, pattern="^location$"),
):
    where_sql, params = build_weather_where(
        route=route,
        location=location,
        year=year,
    )

    select_cols = ["d.season"]
    group_cols = ["d.season"]
    order_cols = ["FIELD(d.season, 'Winter', 'Spring', 'Summer', 'Autumn')"]

    if groupBy == "location":
        select_cols.extend(["l.location_id", "l.location_name"])
        group_cols.extend(["l.location_id", "l.location_name"])
        order_cols.append("l.location_id")

    rows = fetch_all(
        f"""
        SELECT {', '.join(select_cols)},
               COUNT(*) AS record_count,
               ROUND(AVG((w.temperature_max + w.temperature_min) / 2), 2) AS avg_temp_c,
               ROUND(AVG(w.temperature_max), 2) AS avg_temp_max_c,
               ROUND(AVG(w.temperature_min), 2) AS avg_temp_min_c,
               ROUND(SUM(w.precipitation_mm), 2) AS total_precipitation_mm,
               ROUND(AVG(w.precipitation_mm), 2) AS avg_precipitation_mm,
               ROUND(SUM(w.snowfall_cm), 2) AS total_snowfall_cm,
               COALESCE(SUM(CASE WHEN w.snowfall_cm > 0 THEN 1 ELSE 0 END), 0) AS snowfall_days,
               ROUND(AVG(w.wind_speed_max_kmh), 2) AS avg_wind_max_kmh
        FROM FactWeatherDaily w
        JOIN DimDate d ON w.date_id = d.date_id
        JOIN DimLocation l ON w.location_id = l.location_id
        WHERE {where_sql}
        GROUP BY {', '.join(group_cols)}
        ORDER BY {', '.join(order_cols)}
        """,
        params,
    )

    total_records = 0
    for r in rows:
        r["record_count"] = int(r["record_count"] or 0)
        r["snowfall_days"] = int(r["snowfall_days"] or 0)
        total_records += r["record_count"]

    return ok_envelope(
        rows,
        filters={"route": route, "location": location, "year": year, "groupBy": groupBy},
        count=total_records,
        source_note="Seasonal aggregation from FactWeatherDaily & DimDate.season",
    )
