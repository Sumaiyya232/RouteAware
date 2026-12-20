from fastapi import APIRouter
from ..db import fetch_all
from ..helpers import ok_envelope

router = APIRouter(prefix="/api", tags=["filters"])


@router.get("/filters")
def get_filters():
    routes = fetch_all(
        "SELECT route_id, route_name, origin_name, destination_name "
        "FROM DimRoute ORDER BY route_id"
    )
    locations = fetch_all(
        "SELECT location_id, location_name, latitude, longitude "
        "FROM DimLocation ORDER BY location_id"
    )
    years_rows = fetch_all("SELECT DISTINCT year FROM DimDate ORDER BY year")
    months = fetch_all(
        "SELECT DISTINCT month, month_name FROM DimDate ORDER BY month"
    )
    seasons_rows = fetch_all(
        "SELECT DISTINCT season FROM DimDate "
        "ORDER BY FIELD(season, 'Winter', 'Spring', 'Summer', 'Autumn')"
    )
    disruption_types = fetch_all(
        "SELECT disruption_type_id, disruption_type "
        "FROM DimDisruptionType ORDER BY disruption_type"
    )

    return ok_envelope(
        {
            "routes": routes,
            "locations": locations,
            "years": [int(r["year"]) for r in years_rows],
            "months": months,
            "seasons": [r["season"] for r in seasons_rows],
            "disruptionTypes": disruption_types,
        },
        source_note="Distinct filter values from DimRoute, DimLocation, DimDate, DimDisruptionType",
    )
