import math
from fastapi import APIRouter, Query
from ..db import fetch_all, fetch_one
from ..helpers import build_disruption_where, ok_envelope, validate_season

router = APIRouter(prefix="/api/conditions", tags=["conditions"])

SORT_ALLOWLIST = {
    "date_desc": "ds.full_date DESC, f.event_id DESC",
    "date_asc": "ds.full_date ASC, f.event_id ASC",
    "duration_desc": "f.duration_hours DESC, ds.full_date DESC",
    "duration_asc": "f.duration_hours ASC, ds.full_date DESC",
    "location": "l.location_name ASC, ds.full_date DESC",
}


@router.get("/summary")
def get_conditions_summary(
    route: str | None = Query(default=None, max_length=16),
    location: str | None = Query(default=None, max_length=16),
    year: int | None = Query(default=None, ge=1990, le=2100),
    month: int | None = Query(default=None, ge=1, le=12),
    season: str | None = Query(default=None, max_length=16),
    disruptionType: str | None = Query(default=None, max_length=100),
):
    valid_season = validate_season(season)
    where_sql, params = build_disruption_where(
        route=route,
        location=location,
        year=year,
        month=month,
        season=valid_season,
        disruption_type=disruptionType,
    )

    base_joins = (
        "FROM FactDisruption f "
        "JOIN DimDate d ON f.start_date_id = d.date_id "
        "JOIN DimLocation l ON f.location_id = l.location_id "
        "JOIN DimDisruptionType dt ON f.disruption_type_id = dt.disruption_type_id "
    )

    totals = fetch_one(
        f"""
        SELECT COUNT(*) AS total_reports,
               COALESCE(SUM(CASE WHEN f.is_synthetic = 1 THEN 1 ELSE 0 END), 0) AS synthetic_reports,
               COALESCE(SUM(CASE WHEN f.is_synthetic = 0 THEN 1 ELSE 0 END), 0) AS verified_reports,
               COUNT(DISTINCT f.location_id) AS locations_affected,
               ROUND(AVG(f.duration_hours), 2) AS avg_duration_hours
        {base_joins}
        WHERE {where_sql}
        """,
        params,
    ) or {
        "total_reports": 0,
        "synthetic_reports": 0,
        "verified_reports": 0,
        "locations_affected": 0,
        "avg_duration_hours": None,
    }

    by_location = fetch_all(
        f"""
        SELECT l.location_id, l.location_name, COUNT(*) AS report_count,
               ROUND(AVG(f.duration_hours), 2) AS avg_duration_hours
        {base_joins}
        WHERE {where_sql}
        GROUP BY l.location_id, l.location_name
        ORDER BY report_count DESC, l.location_id
        """,
        params,
    )

    by_month = fetch_all(
        f"""
        SELECT d.month, d.month_name, COUNT(*) AS report_count
        {base_joins}
        WHERE {where_sql}
        GROUP BY d.month, d.month_name
        ORDER BY d.month
        """,
        params,
    )

    by_season = fetch_all(
        f"""
        SELECT d.season, COUNT(*) AS report_count
        {base_joins}
        WHERE {where_sql}
        GROUP BY d.season
        ORDER BY FIELD(d.season, 'Winter', 'Spring', 'Summer', 'Autumn')
        """,
        params,
    )

    by_year = fetch_all(
        f"""
        SELECT d.year, COUNT(*) AS report_count
        {base_joins}
        WHERE {where_sql}
        GROUP BY d.year
        ORDER BY d.year
        """,
        params,
    )

    by_type = fetch_all(
        f"""
        SELECT dt.disruption_type, COUNT(*) AS report_count
        {base_joins}
        WHERE {where_sql}
        GROUP BY dt.disruption_type
        ORDER BY report_count DESC
        """,
        params,
    )

    by_severity = fetch_all(
        f"""
        SELECT f.severity, COUNT(*) AS report_count
        {base_joins}
        WHERE {where_sql}
        GROUP BY f.severity
        ORDER BY FIELD(f.severity, 'High', 'Medium', 'Low')
        """,
        params,
    )

    by_road_status = fetch_all(
        f"""
        SELECT f.road_status, COUNT(*) AS report_count
        {base_joins}
        WHERE {where_sql}
        GROUP BY f.road_status
        ORDER BY report_count DESC
        """,
        params,
    )

    most_affected = max(by_month, key=lambda x: int(x["report_count"]), default=None)

    return ok_envelope(
        {
            "totals": {
                "total_reports": int(totals["total_reports"] or 0),
                "synthetic_reports": int(totals["synthetic_reports"] or 0),
                "verified_reports": int(totals["verified_reports"] or 0),
                "locations_affected": int(totals["locations_affected"] or 0),
                "avg_duration_hours": totals["avg_duration_hours"],
                "most_affected_month": most_affected["month_name"] if most_affected else None,
                "most_affected_month_count": int(most_affected["report_count"]) if most_affected else 0,
            },
            "by_location": by_location,
            "by_month": by_month,
            "by_season": by_season,
            "by_year": by_year,
            "by_type": by_type,
            "by_severity": by_severity,
            "by_road_status": by_road_status,
        },
        filters={
            "route": route,
            "location": location,
            "year": year,
            "month": month,
            "season": valid_season,
            "disruptionType": disruptionType,
        },
        count=int(totals["total_reports"] or 0),
        source_note="FactDisruption summary (is_synthetic = 1 test data, separate from weather)",
    )


@router.get("/reports")
def get_conditions_reports(
    route: str | None = Query(default=None, max_length=16),
    location: str | None = Query(default=None, max_length=16),
    year: int | None = Query(default=None, ge=1990, le=2100),
    month: int | None = Query(default=None, ge=1, le=12),
    season: str | None = Query(default=None, max_length=16),
    disruptionType: str | None = Query(default=None, max_length=100),
    page: int = Query(default=1, ge=1),
    pageSize: int = Query(default=15, ge=1, le=100),
    sort: str = Query(default="date_desc"),
):
    valid_season = validate_season(season)
    order_sql = SORT_ALLOWLIST.get(sort, SORT_ALLOWLIST["date_desc"])

    where_sql, params = build_disruption_where(
        route=route,
        location=location,
        year=year,
        month=month,
        season=valid_season,
        disruption_type=disruptionType,
    )

    count_row = fetch_one(
        f"""
        SELECT COUNT(*) AS total
        FROM FactDisruption f
        JOIN DimDate d ON f.start_date_id = d.date_id
        JOIN DimDisruptionType dt ON f.disruption_type_id = dt.disruption_type_id
        WHERE {where_sql}
        """,
        params,
    ) or {"total": 0}
    total = int(count_row["total"] or 0)
    total_pages = max(1, math.ceil(total / pageSize)) if total > 0 else 1
    offset = (page - 1) * pageSize

    rows = fetch_all(
        f"""
        SELECT f.event_id, f.route_id, r.route_name,
               f.location_id, l.location_name,
               ds.full_date AS start_date, de.full_date AS end_date,
               dt.disruption_type, f.severity, f.road_status,
               f.duration_hours, f.description,
               f.is_synthetic, f.generation_method,
               s.source_name, s.source_type
        FROM FactDisruption f
        JOIN DimRoute r ON f.route_id = r.route_id
        JOIN DimLocation l ON f.location_id = l.location_id
        JOIN DimDate ds ON f.start_date_id = ds.date_id
        JOIN DimDate d ON f.start_date_id = d.date_id
        LEFT JOIN DimDate de ON f.end_date_id = de.date_id
        JOIN DimDisruptionType dt ON f.disruption_type_id = dt.disruption_type_id
        JOIN DimSource s ON f.source_id = s.source_id
        WHERE {where_sql}
        ORDER BY {order_sql}
        LIMIT %s OFFSET %s
        """,
        (*params, pageSize, offset),
    )
    for row in rows:
        row["is_synthetic"] = bool(row["is_synthetic"])

    return ok_envelope(
        rows,
        filters={
            "route": route,
            "location": location,
            "year": year,
            "month": month,
            "season": valid_season,
            "disruptionType": disruptionType,
        },
        count=len(rows),
        source_note="Paginated FactDisruption event log",
        extra_meta={
            "page": page,
            "pageSize": pageSize,
            "total": total,
            "totalPages": total_pages,
        },
    )
