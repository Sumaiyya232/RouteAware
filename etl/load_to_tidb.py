
import os
import pandas as pd
import mysql.connector
from dotenv import load_dotenv

load_dotenv()

conn = mysql.connector.connect(
    host=os.getenv("TIDB_HOST"),
    port=int(os.getenv("TIDB_PORT")),
    user=os.getenv("TIDB_USER"),
    password=os.getenv("TIDB_PASSWORD"),
    database=os.getenv("TIDB_DATABASE"),
    ssl_ca="/etc/ssl/cert.pem"
)

cursor = conn.cursor()

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CLEAN = os.path.join(BASE, "staging", "cleaned")

weather = pd.read_csv(os.path.join(CLEAN, "weather_clean.csv"))
roads = pd.read_csv(os.path.join(CLEAN, "osm_roads_clean.csv"))
routes = pd.read_csv(os.path.join(CLEAN, "routes_clean.csv"))
disruptions = pd.read_csv(os.path.join(CLEAN, "disruptions_clean.csv"))
locations = pd.read_csv(os.path.join(BASE, "etl", "locations.csv"))


def clean(value):
    if pd.isna(value):
        return None
    return value


def insert_many(sql, rows):
    if rows:
        cursor.executemany(sql, rows)
        conn.commit()


try:
    # CLEAR EXISTING DATA BEFORE RELOADING
    for table in [
        "FactDisruption",
        "FactWeatherDaily",
        "DimRoadSegment",
        "DimDisruptionType",
        "DimRoute",
        "DimSource",
        "DimLocation",
        "DimDate"
    ]:
        cursor.execute(f"DELETE FROM {table}")

    conn.commit()

    # 1. LOCATION DIMENSION
    insert_many(
        """INSERT INTO DimLocation
        (location_id, location_name, latitude, longitude)
        VALUES (%s, %s, %s, %s)""",
        [
            (r.location_id, r.name, r.lat, r.lon)
            for r in locations.itertuples(index=False)
        ]
    )

    # 2. ROUTE DIMENSION
    route_rows = []

    for r in routes.itertuples(index=False):
        origin = locations.loc[
            locations["location_id"] == r.origin_id, "name"
        ].iloc[0]

        destination = locations.loc[
            locations["location_id"] == r.destination_id, "name"
        ].iloc[0]

        route_rows.append((
            r.route_id,
            r.route_name,
            origin,
            destination,
            r.distance_km,
            r.duration_hours,
            "driving-car"
        ))

    insert_many(
        """INSERT INTO DimRoute
        (route_id, route_name, origin_name, destination_name,
         distance_km, estimated_duration_hours, routing_profile)
        VALUES (%s, %s, %s, %s, %s, %s, %s)""",
        route_rows
    )

    # 3. SOURCE DIMENSION
    sources = [
        ("Open-Meteo Historical Archive", "Historical Weather"),
        ("Synthetic", "Synthetic Test Data")
    ]

    insert_many(
        """INSERT INTO DimSource
        (source_name, source_type)
        VALUES (%s, %s)""",
        sources
    )

    cursor.execute("SELECT source_id, source_name FROM DimSource")
    source_ids = {
        name: source_id for source_id, name in cursor.fetchall()
    }

    # 4. DISRUPTION TYPE DIMENSION
    types = sorted(
        disruptions["disruption_type"].dropna().unique()
    )

    insert_many(
        """INSERT INTO DimDisruptionType
        (disruption_type) VALUES (%s)""",
        [(t,) for t in types]
    )

    cursor.execute(
        """SELECT disruption_type_id, disruption_type
        FROM DimDisruptionType"""
    )

    type_ids = {
        name: type_id for type_id, name in cursor.fetchall()
    }

    # 5. DATE DIMENSION
    all_dates = set()

    for column in [
        weather["observation_date"],
        disruptions["event_start_date"],
        disruptions["event_end_date"]
    ]:
        for value in column.dropna():
            all_dates.add(pd.to_datetime(value).date())

    date_rows = []

    for day in sorted(all_dates):
        d = pd.Timestamp(day)
        month = d.month

        if month in [12, 1, 2]:
            season = "Winter"
        elif month in [3, 4, 5]:
            season = "Spring"
        elif month in [6, 7, 8]:
            season = "Summer"
        else:
            season = "Autumn"

        date_rows.append((
            int(d.strftime("%Y%m%d")),
            d.date(),
            d.day,
            month,
            d.strftime("%B"),
            (month - 1) // 3 + 1,
            d.year,
            season
        ))

    insert_many(
        """INSERT INTO DimDate
        (date_id, full_date, day, month, month_name, quarter, year, season)
        VALUES (%s, %s, %s, %s, %s, %s, %s, %s)""",
        date_rows
    )

    # 6. WEATHER FACT
    weather_rows = []

    for r in weather.itertuples(index=False):
        weather_rows.append((
            int(pd.to_datetime(r.observation_date).strftime("%Y%m%d")),
            r.location_id,
            source_ids["Open-Meteo Historical Archive"],
            clean(r.temperature_max),
            clean(r.temperature_min),
            clean(r.precipitation_mm),
            clean(r.snowfall_cm),
            clean(r.wind_speed_max_kmh)
        ))

    insert_many(
        """INSERT INTO FactWeatherDaily
        (date_id, location_id, source_id, temperature_max,
         temperature_min, precipitation_mm, snowfall_cm, wind_speed_max_kmh)
        VALUES (%s, %s, %s, %s, %s, %s, %s, %s)""",
        weather_rows
    )

    # 7. DISRUPTION FACT
    disruption_rows = []

    for r in disruptions.itertuples(index=False):
        start_id = int(
            pd.to_datetime(r.event_start_date).strftime("%Y%m%d")
        )
        end_id = int(
            pd.to_datetime(r.event_end_date).strftime("%Y%m%d")
        )

        disruption_rows.append((
            r.event_id,
            r.route_id,
            r.location_id,
            start_id,
            end_id,
            type_ids[r.disruption_type],
            source_ids["Synthetic"],
            clean(r.severity),
            clean(r.road_status),
            clean(r.duration_hours),
            clean(r.description),
            bool(r.is_synthetic),
            clean(r.generation_method)
        ))

    insert_many(
        """INSERT INTO FactDisruption
        (event_id, route_id, location_id, start_date_id, end_date_id,
         disruption_type_id, source_id, severity, road_status,
         duration_hours, description, is_synthetic, generation_method)
        VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)""",
        disruption_rows
    )

    # 8. OSM ROAD REFERENCE
    road_rows = []

    for r in roads.itertuples(index=False):
        road_rows.append((
            int(r.osm_way_id),
            clean(r.road_name),
            clean(r.road_reference),
            clean(r.highway_type),
            clean(r.surface),
            clean(r.smoothness),
            clean(r.access),
            clean(r.motor_vehicle),
            clean(r.bridge),
            clean(r.tunnel),
            clean(r.maxspeed),
            clean(r.lanes),
            clean(r.geometry),
            clean(r.coordinate_count),
            clean(r.source),
            clean(r.collection_date)
        ))

    insert_many(
        """INSERT INTO DimRoadSegment
        (osm_way_id, road_name, road_reference, highway_type, surface,
         smoothness, access, motor_vehicle, bridge, tunnel, maxspeed,
         lanes, geometry, coordinate_count, source, collection_date)
        VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)""",
        road_rows
    )

    # VERIFY ROW COUNTS
    print("\n========== DATA LOADING COMPLETE ==========")

    for table in [
        "DimDate",
        "DimLocation",
        "DimSource",
        "DimRoute",
        "DimDisruptionType",
        "FactWeatherDaily",
        "FactDisruption",
        "DimRoadSegment"
    ]:
        cursor.execute(f"SELECT COUNT(*) FROM {table}")
        print(table, ":", cursor.fetchone()[0], "rows")

except Exception as e:
    conn.rollback()
    print("\nLOADING FAILED:", e)

finally:
    cursor.close()
    conn.close()
