from fastapi import APIRouter, HTTPException, Query
from ..db import fetch_all, fetch_one
from ..helpers import load_route_polylines, ok_envelope

router = APIRouter(prefix="/api", tags=["routes"])

ROUTE_SELECT = """
SELECT r.route_id, r.route_name, r.origin_name, r.destination_name,
       r.distance_km, r.estimated_duration_hours, r.routing_profile,
       lo.location_id AS origin_id, lo.latitude AS origin_lat, lo.longitude AS origin_lon,
       ld.location_id AS destination_id, ld.latitude AS destination_lat, ld.longitude AS destination_lon
FROM DimRoute r
LEFT JOIN DimLocation lo ON lo.location_name = r.origin_name
LEFT JOIN DimLocation ld ON ld.location_name = r.destination_name
"""


def _attach_polylines(rows: list[dict]) -> list[dict]:
    polylines = load_route_polylines()
    for r in rows:
        r["encoded_polyline"] = polylines.get(r["route_id"])
    return rows


@router.get("/routes")
def list_routes(
    search: str | None = Query(default=None, max_length=100),
    origin: str | None = Query(default=None, max_length=100),
    destination: str | None = Query(default=None, max_length=100),
):
    clauses = ["1=1"]
    params: list[str] = []
    if search and search.strip():
        like = f"%{search.strip()}%"
        clauses.append("(r.route_name LIKE %s OR r.origin_name LIKE %s OR r.destination_name LIKE %s)")
        params.extend([like, like, like])
    if origin and origin.strip():
        clauses.append("r.origin_name = %s")
        params.append(origin.strip())
    if destination and destination.strip():
        clauses.append("r.destination_name = %s")
        params.append(destination.strip())

    rows = fetch_all(
        f"{ROUTE_SELECT} WHERE {' AND '.join(clauses)} ORDER BY r.route_id",
        tuple(params),
    )
    _attach_polylines(rows)

    return ok_envelope(
        rows,
        filters={"search": search, "origin": origin, "destination": destination},
        count=len(rows),
        source_note="DimRoute joined with DimLocation coordinates + OpenRouteService polylines",
    )


@router.get("/routes/compare")
def compare_routes(ids: str = Query(..., min_length=2, max_length=64)):
    route_ids = [item.strip() for item in ids.split(",") if item.strip()]
    if len(route_ids) < 2 or len(route_ids) > 4:
        raise HTTPException(
            status_code=400,
            detail={
                "code": "INVALID_COMPARE_IDS",
                "message": "Provide between 2 and 4 comma-separated route IDs (e.g. ids=R01,R02).",
            },
        )

    placeholders = ", ".join(["%s"] * len(route_ids))
    routes = fetch_all(
        f"{ROUTE_SELECT} WHERE r.route_id IN ({placeholders}) ORDER BY r.route_id",
        tuple(route_ids),
    )
    _attach_polylines(routes)

    results = []
    for r in routes:
        w = fetch_one(
            """
            SELECT ROUND(AVG((w.temperature_max + w.temperature_min) / 2), 2) AS avg_temp_c,
                   ROUND(SUM(w.precipitation_mm), 2) AS total_precipitation_mm,
                   ROUND(SUM(w.snowfall_cm), 2) AS total_snowfall_cm,
                   ROUND(AVG(w.wind_speed_max_kmh), 2) AS avg_wind_max_kmh
            FROM FactWeatherDaily w
            JOIN DimLocation l ON w.location_id = l.location_id
            WHERE l.location_name IN (%s, %s)
            """,
            (r["origin_name"], r["destination_name"]),
        ) or {}
        d = fetch_one(
            """
            SELECT COUNT(*) AS total_disruption_reports,
                   COALESCE(SUM(CASE WHEN is_synthetic = 1 THEN 1 ELSE 0 END), 0) AS synthetic_disruption_reports
            FROM FactDisruption
            WHERE route_id = %s
            """,
            (r["route_id"],),
        ) or {"total_disruption_reports": 0, "synthetic_disruption_reports": 0}

        results.append({
            **r,
            "avg_temp_c": w.get("avg_temp_c"),
            "total_precipitation_mm": w.get("total_precipitation_mm"),
            "total_snowfall_cm": w.get("total_snowfall_cm"),
            "avg_wind_max_kmh": w.get("avg_wind_max_kmh"),
            "total_disruption_reports": int(d["total_disruption_reports"] or 0),
            "synthetic_disruption_reports": int(d["synthetic_disruption_reports"] or 0),
        })

    return ok_envelope(
        results,
        filters={"ids": ",".join(route_ids)},
        count=len(results),
        source_note="Route comparison across DimRoute, FactWeatherDaily endpoints, FactDisruption",
    )


@router.get("/routes/{route_id}")
def get_route_detail(route_id: str):
    route = fetch_one(f"{ROUTE_SELECT} WHERE r.route_id = %s", (route_id,))
    if not route:
        raise HTTPException(
            status_code=404,
            detail={
                "code": "ROUTE_NOT_FOUND",
                "message": f"Route '{route_id}' was not found in DimRoute.",
            },
        )
    _attach_polylines([route])

    weather_summary = fetch_all(
        """
        SELECT l.location_id, l.location_name,
               COUNT(*) AS record_count,
               ROUND(AVG((w.temperature_max + w.temperature_min) / 2), 2) AS avg_temp_c,
               ROUND(AVG(w.temperature_max), 2) AS avg_temp_max_c,
               ROUND(AVG(w.temperature_min), 2) AS avg_temp_min_c,
               ROUND(SUM(w.precipitation_mm), 2) AS total_precipitation_mm,
               ROUND(SUM(w.snowfall_cm), 2) AS total_snowfall_cm,
               COALESCE(SUM(CASE WHEN w.snowfall_cm > 0 THEN 1 ELSE 0 END), 0) AS snowfall_days,
               ROUND(AVG(w.wind_speed_max_kmh), 2) AS avg_wind_max_kmh
        FROM FactWeatherDaily w
        JOIN DimLocation l ON w.location_id = l.location_id
        WHERE l.location_name IN (%s, %s)
        GROUP BY l.location_id, l.location_name
        ORDER BY l.location_id
        """,
        (route["origin_name"], route["destination_name"]),
    )
    for ws in weather_summary:
        ws["record_count"] = int(ws["record_count"] or 0)
        ws["snowfall_days"] = int(ws["snowfall_days"] or 0)

    d_totals = fetch_one(
        """
        SELECT COUNT(*) AS total_reports,
               COALESCE(SUM(CASE WHEN is_synthetic = 1 THEN 1 ELSE 0 END), 0) AS synthetic_reports,
               COALESCE(SUM(CASE WHEN is_synthetic = 0 THEN 1 ELSE 0 END), 0) AS verified_reports,
               ROUND(AVG(duration_hours), 2) AS avg_duration_hours
        FROM FactDisruption
        WHERE route_id = %s
        """,
        (route_id,),
    ) or {"total_reports": 0, "synthetic_reports": 0, "verified_reports": 0, "avg_duration_hours": None}

    by_type = fetch_all(
        """
        SELECT dt.disruption_type, COUNT(*) AS report_count
        FROM FactDisruption f
        JOIN DimDisruptionType dt ON f.disruption_type_id = dt.disruption_type_id
        WHERE f.route_id = %s
        GROUP BY dt.disruption_type
        ORDER BY report_count DESC
        """,
        (route_id,),
    )

    return ok_envelope(
        {
            "route": route,
            "weather_summary": weather_summary,
            "disruption_summary": {
                "total_reports": int(d_totals["total_reports"] or 0),
                "synthetic_reports": int(d_totals["synthetic_reports"] or 0),
                "verified_reports": int(d_totals["verified_reports"] or 0),
                "avg_duration_hours": d_totals["avg_duration_hours"],
                "by_type": by_type,
            },
        },
        filters={"route_id": route_id},
        source_note="DimRoute detail + endpoint weather + synthetic disruption summary",
    )


@router.get("/locations")
def list_locations(route: str | None = Query(default=None, max_length=16)):
    where_clause = "1=1"
    params: list[str] = []
    if route:
        where_clause = (
            "l.location_name IN ("
            "SELECT origin_name FROM DimRoute WHERE route_id = %s "
            "UNION SELECT destination_name FROM DimRoute WHERE route_id = %s)"
        )
        params.extend([route, route])

    rows = fetch_all(
        f"""
        SELECT l.location_id, l.location_name, l.latitude, l.longitude,
               (SELECT COUNT(*) FROM FactWeatherDaily w WHERE w.location_id = l.location_id) AS weather_days,
               (SELECT COUNT(*) FROM FactDisruption f WHERE f.location_id = l.location_id) AS disruption_reports
        FROM DimLocation l
        WHERE {where_clause}
        ORDER BY l.location_id
        """,
        tuple(params),
    )
    for r in rows:
        r["weather_days"] = int(r["weather_days"] or 0)
        r["disruption_reports"] = int(r["disruption_reports"] or 0)

    return ok_envelope(
        rows,
        filters={"route": route},
        count=len(rows),
        source_note="DimLocation coordinates with observation & disruption counts",
    )
