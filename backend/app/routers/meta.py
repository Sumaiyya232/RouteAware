from fastapi import APIRouter
from ..db import fetch_all, fetch_one
from ..helpers import ok_envelope

router = APIRouter(prefix="/api", tags=["meta"])

TABLE_ROLES = [
    ("DimDate", "Date Dimension (calendar + season)"),
    ("DimLocation", "Location Dimension (coordinates)"),
    ("DimRoute", "Route Dimension (corridors & est. duration)"),
    ("DimSource", "Source Dimension"),
    ("DimDisruptionType", "Disruption Type Dimension"),
    ("FactWeatherDaily", "Fact (daily historical weather)"),
    ("FactDisruption", "Fact (synthetic road-condition events)"),
    ("DimRoadSegment", "Reference (unlinked OSM road segments)"),
]


@router.get("/meta")
def get_meta():
    tables = []
    for table_name, role in TABLE_ROLES:
        row = fetch_one(f"SELECT COUNT(*) AS cnt FROM {table_name}") or {"cnt": 0}
        tables.append({
            "table_name": table_name,
            "row_count": int(row["cnt"] or 0),
            "role": role,
        })

    w_period = fetch_one(
        """
        SELECT MIN(d.full_date) AS period_from,
               MAX(d.full_date) AS period_to,
               COUNT(*) AS total_rows
        FROM FactWeatherDaily w
        JOIN DimDate d ON w.date_id = d.date_id
        """
    ) or {"period_from": None, "period_to": None, "total_rows": 0}

    d_period = fetch_one(
        """
        SELECT MIN(d.full_date) AS period_from,
               MAX(d.full_date) AS period_to,
               COUNT(*) AS total_rows,
               COALESCE(SUM(CASE WHEN f.is_synthetic = 1 THEN 1 ELSE 0 END), 0) AS synthetic_rows,
               COALESCE(SUM(CASE WHEN f.is_synthetic = 0 THEN 1 ELSE 0 END), 0) AS verified_rows
        FROM FactDisruption f
        JOIN DimDate d ON f.start_date_id = d.date_id
        """
    ) or {
        "period_from": None,
        "period_to": None,
        "total_rows": 0,
        "synthetic_rows": 0,
        "verified_rows": 0,
    }

    sources = fetch_all(
        "SELECT source_id, source_name, source_type FROM DimSource ORDER BY source_id"
    )

    return ok_envelope(
        {
            "tables": tables,
            "weather_period": {
                "from": w_period["period_from"],
                "to": w_period["period_to"],
                "total_rows": int(w_period["total_rows"] or 0),
            },
            "disruptions_period": {
                "from": d_period["period_from"],
                "to": d_period["period_to"],
                "total_rows": int(d_period["total_rows"] or 0),
                "synthetic_rows": int(d_period["synthetic_rows"] or 0),
                "verified_rows": int(d_period["verified_rows"] or 0),
            },
            "sources": sources,
            "season_definition": "Winter = Dec–Feb, Spring = Mar–May, Summer = Jun–Aug, Autumn = Sep–Nov",
            "database_engine": "MySQL / TiDB Star Schema",
        },
        source_note="Live warehouse metadata from MySQL",
    )
