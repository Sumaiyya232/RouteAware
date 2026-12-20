from fastapi import APIRouter, Query
from ..db import fetch_one
from ..helpers import build_disruption_where, build_weather_where, ok_envelope, validate_season

router = APIRouter(prefix="/api", tags=["kpis"])


@router.get("/kpis")
def get_kpis(
    route: str | None = Query(default=None, max_length=16),
    location: str | None = Query(default=None, max_length=16),
    year: int | None = Query(default=None, ge=1990, le=2100),
    month: int | None = Query(default=None, ge=1, le=12),
    season: str | None = Query(default=None, max_length=16),
):
    valid_season = validate_season(season)

    # 1. Route KPIs
    route_clauses = ["1=1"]
    route_params: list[str] = []
    if route:
        route_clauses.append("r.route_id = %s")
        route_params.append(route)
    if location:
        route_clauses.append(
            "(r.origin_name = (SELECT location_name FROM DimLocation WHERE location_id = %s) "
            "OR r.destination_name = (SELECT location_name FROM DimLocation WHERE location_id = %s))"
        )
        route_params.extend([location, location])

    route_row = fetch_one(
        f"""
        SELECT COUNT(*) AS total_routes,
               ROUND(AVG(r.distance_km), 2) AS avg_distance_km,
               MAX(r.distance_km) AS longest_route_km,
               ROUND(AVG(r.estimated_duration_hours), 2) AS avg_estimated_duration_hours
        FROM DimRoute r
        WHERE {' AND '.join(route_clauses)}
        """,
        tuple(route_params),
    ) or {
        "total_routes": 0,
        "avg_distance_km": None,
        "longest_route_km": None,
        "avg_estimated_duration_hours": None,
    }

    # 2. Weather KPIs
    w_where, w_params = build_weather_where(
        route=route,
        location=location,
        year=year,
        month=month,
        season=valid_season,
    )
    weather_row = fetch_one(
        f"""
        SELECT COUNT(*) AS total_weather_observations,
               ROUND(AVG(w.temperature_max), 2) AS avg_temp_max_c,
               ROUND(AVG(w.temperature_min), 2) AS avg_temp_min_c,
               ROUND(AVG((w.temperature_max + w.temperature_min) / 2), 2) AS avg_temp_c,
               ROUND(SUM(w.precipitation_mm), 2) AS total_precipitation_mm,
               ROUND(AVG(w.precipitation_mm), 2) AS avg_precipitation_mm,
               ROUND(SUM(w.snowfall_cm), 2) AS total_snowfall_cm,
               COALESCE(SUM(CASE WHEN w.snowfall_cm > 0 THEN 1 ELSE 0 END), 0) AS snowfall_days,
               ROUND(AVG(w.wind_speed_max_kmh), 2) AS avg_wind_max_kmh,
               MAX(w.wind_speed_max_kmh) AS peak_wind_max_kmh,
               MIN(d.full_date) AS period_from,
               MAX(d.full_date) AS period_to,
               COUNT(DISTINCT d.year) AS years_count
        FROM FactWeatherDaily w
        JOIN DimDate d ON w.date_id = d.date_id
        JOIN DimLocation l ON w.location_id = l.location_id
        WHERE {w_where}
        """,
        w_params,
    ) or {}

    years_count = int(weather_row.pop("years_count", 0) or 0)
    weather_row["snowfall_days"] = int(weather_row.get("snowfall_days") or 0)
    weather_row["total_weather_observations"] = int(weather_row.get("total_weather_observations") or 0)

    # 3. Disruption KPIs
    d_where, d_params = build_disruption_where(
        route=route,
        location=location,
        year=year,
        month=month,
        season=valid_season,
    )
    disruption_row = fetch_one(
        f"""
        SELECT COUNT(*) AS total_disruption_reports,
               COALESCE(SUM(CASE WHEN f.is_synthetic = 1 THEN 1 ELSE 0 END), 0) AS synthetic_reports,
               COALESCE(SUM(CASE WHEN f.is_synthetic = 0 THEN 1 ELSE 0 END), 0) AS verified_reports,
               COUNT(DISTINCT f.location_id) AS locations_affected,
               ROUND(AVG(f.duration_hours), 2) AS avg_disruption_duration_hours
        FROM FactDisruption f
        JOIN DimDate d ON f.start_date_id = d.date_id
        JOIN DimDisruptionType dt ON f.disruption_type_id = dt.disruption_type_id
        WHERE {d_where}
        """,
        d_params,
    ) or {
        "total_disruption_reports": 0,
        "synthetic_reports": 0,
        "verified_reports": 0,
        "locations_affected": 0,
        "avg_disruption_duration_hours": None,
    }
    disruption_row["total_disruption_reports"] = int(disruption_row["total_disruption_reports"] or 0)
    disruption_row["synthetic_reports"] = int(disruption_row["synthetic_reports"] or 0)
    disruption_row["verified_reports"] = int(disruption_row["verified_reports"] or 0)
    disruption_row["locations_affected"] = int(disruption_row["locations_affected"] or 0)

    return ok_envelope(
        {
            "routes": route_row,
            "weather": weather_row,
            "disruptions": disruption_row,
            "years_of_weather_data": years_count,
        },
        filters={
            "route": route,
            "location": location,
            "year": year,
            "month": month,
            "season": valid_season,
        },
        period={
            "from": weather_row.get("period_from"),
            "to": weather_row.get("period_to"),
        },
        source_note="Aggregated directly in SQL from DimRoute, FactWeatherDaily, FactDisruption",
    )
