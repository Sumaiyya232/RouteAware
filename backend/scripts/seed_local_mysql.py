"""
Additive local MySQL 8.0 seeding script for RouteAware.
Creates the `routeaware` database & tables from sql/routeaware_local_schema.sql
and loads all cleaned CSV datasets from staging/cleaned/ + etl/locations.csv.

Existing etl/load_to_tidb.py is untouched.
"""

import os
from pathlib import Path
import pandas as pd
import mysql.connector
from dotenv import load_dotenv

BACKEND_DIR = Path(__file__).resolve().parent.parent
PROJECT_ROOT = BACKEND_DIR.parent
SCHEMA_SQL = PROJECT_ROOT / "sql" / "routeaware_local_schema.sql"
CLEAN_DIR = PROJECT_ROOT / "staging" / "cleaned"
LOCATIONS_CSV = PROJECT_ROOT / "etl" / "locations.csv"

load_dotenv(BACKEND_DIR / ".env")


def clean_val(value):
    if pd.isna(value):
        return None
    return value


def get_connection(database: str | None = None):
    ssl_ca = (os.getenv("DB_SSL_CA") or "").strip()
    kwargs: dict = {
        "host": os.getenv("DB_HOST", "127.0.0.1"),
        "port": int(os.getenv("DB_PORT", "3306")),
        "user": os.getenv("DB_USER", "root"),
        "password": os.getenv("DB_PASSWORD", ""),
    }
    if database:
        kwargs["database"] = database
    if ssl_ca:
        if ssl_ca.lower() == "auto":
            import certifi
            kwargs["ssl_ca"] = certifi.where()
        else:
            kwargs["ssl_ca"] = ssl_ca
        kwargs["ssl_verify_cert"] = True
    return mysql.connector.connect(**kwargs)


def run_schema_ddl():
    sql_text = SCHEMA_SQL.read_text(encoding="utf-8")
    conn = get_connection(database=None)
    cursor = conn.cursor()
    try:
        for stmt in [s.strip() for s in sql_text.split(";") if s.strip()]:
            cursor.execute(stmt)
        conn.commit()
    finally:
        cursor.close()
        conn.close()


def main():
    print("1. Ensuring local MySQL schema exists...")
    run_schema_ddl()

    db_name = os.getenv("DB_DATABASE", "routeaware")
    conn = get_connection(database=db_name)
    cursor = conn.cursor()

    weather = pd.read_csv(CLEAN_DIR / "weather_clean.csv")
    roads = pd.read_csv(CLEAN_DIR / "osm_roads_clean.csv")
    routes = pd.read_csv(CLEAN_DIR / "routes_clean.csv")
    disruptions = pd.read_csv(CLEAN_DIR / "disruptions_clean.csv")
    locations = pd.read_csv(LOCATIONS_CSV)

    def insert_many(sql: str, rows: list[tuple]):
        if rows:
            cursor.executemany(sql, rows)
            conn.commit()

    try:
        print("2. Clearing existing rows in child-to-parent order...")
        for table in [
            "FactDisruption",
            "FactWeatherDaily",
            "DimRoadSegment",
            "DimDisruptionType",
            "DimRoute",
            "DimSource",
            "DimLocation",
            "DimDate",
        ]:
            cursor.execute(f"DELETE FROM {table}")
        conn.commit()

        # 1. DimLocation
        insert_many(
            "INSERT INTO DimLocation (location_id, location_name, latitude, longitude) VALUES (%s, %s, %s, %s)",
            [(r.location_id, r.name, float(r.lat), float(r.lon)) for r in locations.itertuples(index=False)],
        )

        # 2. DimRoute
        route_rows = []
        for r in routes.itertuples(index=False):
            origin = locations.loc[locations["location_id"] == r.origin_id, "name"].iloc[0]
            dest = locations.loc[locations["location_id"] == r.destination_id, "name"].iloc[0]
            route_rows.append((
                r.route_id,
                r.route_name,
                origin,
                dest,
                float(r.distance_km),
                float(r.duration_hours),
                "driving-car",
            ))
        insert_many(
            """INSERT INTO DimRoute
            (route_id, route_name, origin_name, destination_name,
             distance_km, estimated_duration_hours, routing_profile)
            VALUES (%s, %s, %s, %s, %s, %s, %s)""",
            route_rows,
        )

        # 3. DimSource
        insert_many(
            "INSERT INTO DimSource (source_name, source_type) VALUES (%s, %s)",
            [
                ("Open-Meteo Historical Archive", "Historical Weather"),
                ("Synthetic", "Synthetic Test Data"),
            ],
        )
        cursor.execute("SELECT source_id, source_name FROM DimSource")
        source_ids = {name: sid for sid, name in cursor.fetchall()}

        # 4. DimDisruptionType
        types = sorted(disruptions["disruption_type"].dropna().unique())
        insert_many(
            "INSERT INTO DimDisruptionType (disruption_type) VALUES (%s)",
            [(t,) for t in types],
        )
        cursor.execute("SELECT disruption_type_id, disruption_type FROM DimDisruptionType")
        type_ids = {name: tid for tid, name in cursor.fetchall()}

        # 5. DimDate
        all_dates = set()
        for col in [weather["observation_date"], disruptions["event_start_date"], disruptions["event_end_date"]]:
            for val in col.dropna():
                all_dates.add(pd.to_datetime(val).date())

        date_rows = []
        for day in sorted(all_dates):
            d = pd.Timestamp(day)
            m = d.month
            season = (
                "Winter" if m in (12, 1, 2)
                else "Spring" if m in (3, 4, 5)
                else "Summer" if m in (6, 7, 8)
                else "Autumn"
            )
            date_rows.append((
                int(d.strftime("%Y%m%d")),
                d.date(),
                d.day,
                m,
                d.strftime("%B"),
                (m - 1) // 3 + 1,
                d.year,
                season,
            ))
        insert_many(
            """INSERT INTO DimDate
            (date_id, full_date, day, month, month_name, quarter, year, season)
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s)""",
            date_rows,
        )

        # 6. FactWeatherDaily
        weather_rows = [
            (
                int(pd.to_datetime(r.observation_date).strftime("%Y%m%d")),
                r.location_id,
                source_ids["Open-Meteo Historical Archive"],
                clean_val(r.temperature_max),
                clean_val(r.temperature_min),
                clean_val(r.precipitation_mm),
                clean_val(r.snowfall_cm),
                clean_val(r.wind_speed_max_kmh),
            )
            for r in weather.itertuples(index=False)
        ]
        insert_many(
            """INSERT INTO FactWeatherDaily
            (date_id, location_id, source_id, temperature_max,
             temperature_min, precipitation_mm, snowfall_cm, wind_speed_max_kmh)
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s)""",
            weather_rows,
        )

        # 7. FactDisruption
        disruption_rows = [
            (
                r.event_id,
                r.route_id,
                r.location_id,
                int(pd.to_datetime(r.event_start_date).strftime("%Y%m%d")),
                int(pd.to_datetime(r.event_end_date).strftime("%Y%m%d")),
                type_ids[r.disruption_type],
                source_ids["Synthetic"],
                clean_val(r.severity),
                clean_val(r.road_status),
                int(r.duration_hours) if not pd.isna(r.duration_hours) else None,
                clean_val(r.description),
                int(bool(r.is_synthetic)),
                clean_val(r.generation_method),
            )
            for r in disruptions.itertuples(index=False)
        ]
        insert_many(
            """INSERT INTO FactDisruption
            (event_id, route_id, location_id, start_date_id, end_date_id,
             disruption_type_id, source_id, severity, road_status,
             duration_hours, description, is_synthetic, generation_method)
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)""",
            disruption_rows,
        )

        # 8. DimRoadSegment
        road_rows = [
            (
                int(r.osm_way_id),
                clean_val(r.road_name),
                clean_val(r.road_reference),
                clean_val(r.highway_type),
                clean_val(r.surface),
                clean_val(r.smoothness),
                clean_val(r.access),
                clean_val(r.motor_vehicle),
                clean_val(r.bridge),
                clean_val(r.tunnel),
                clean_val(r.maxspeed),
                clean_val(r.lanes),
                clean_val(r.geometry),
                int(r.coordinate_count) if not pd.isna(r.coordinate_count) else None,
                clean_val(r.source),
                clean_val(r.collection_date),
            )
            for r in roads.itertuples(index=False)
        ]
        insert_many(
            """INSERT INTO DimRoadSegment
            (osm_way_id, road_name, road_reference, highway_type, surface,
             smoothness, access, motor_vehicle, bridge, tunnel, maxspeed,
             lanes, geometry, coordinate_count, source, collection_date)
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)""",
            road_rows,
        )

        print("\n========== LOCAL MYSQL SEEDING COMPLETE ==========")
        for table in [
            "DimDate",
            "DimLocation",
            "DimSource",
            "DimRoute",
            "DimDisruptionType",
            "FactWeatherDaily",
            "FactDisruption",
            "DimRoadSegment",
        ]:
            cursor.execute(f"SELECT COUNT(*) FROM {table}")
            print(f"  {table:<20}: {cursor.fetchone()[0]} rows")

    finally:
        cursor.close()
        conn.close()


if __name__ == "__main__":
    main()
