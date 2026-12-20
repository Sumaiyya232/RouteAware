
import pandas as pd
import json
import os

# Project folders
os.makedirs("staging/cleaned", exist_ok=True)

# Read original datasets
weather = pd.read_csv("staging/weather_routeaware_daily.csv")
roads = pd.read_csv("staging/osm_roads.csv")
routes = pd.read_csv("staging/ors_routes.csv")
disruptions = pd.read_csv(
    "raw/road_disruptions/synthetic_road_disruptions.csv"
)
locations = pd.read_csv("etl/locations.csv")

# Clean text columns
def clean_text(df):
    for col in df.columns:
        if pd.api.types.is_string_dtype(df[col]):
            df[col] = df[col].str.strip()
            df[col] = df[col].replace("", pd.NA)
    return df


weather = clean_text(weather)
roads = clean_text(roads)
routes = clean_text(routes)
disruptions = clean_text(disruptions)

# Convert dates
weather["observation_date"] = pd.to_datetime(
    weather["observation_date"], errors="coerce"
)

routes["collection_date"] = pd.to_datetime(
    routes["collection_date"], errors="coerce", utc=True
)

roads["collection_date"] = pd.to_datetime(
    roads["collection_date"], errors="coerce", utc=True
)

disruptions["event_start_date"] = pd.to_datetime(
    disruptions["event_start_date"], errors="coerce"
)

disruptions["event_end_date"] = pd.to_datetime(
    disruptions["event_end_date"], errors="coerce"
)

# Convert numeric columns
weather_numbers = [
    "temperature_max", "temperature_min",
    "precipitation_mm", "snowfall_cm",
    "wind_speed_max_kmh", "latitude", "longitude"
]

route_numbers = [
    "distance_m", "distance_km",
    "duration_seconds", "duration_minutes",
    "duration_hours"
]

road_numbers = [
    "osm_way_id", "maxspeed", "lanes", "coordinate_count"
]

for col in weather_numbers:
    weather[col] = pd.to_numeric(weather[col], errors="coerce")

for col in route_numbers:
    routes[col] = pd.to_numeric(routes[col], errors="coerce")

for col in road_numbers:
    roads[col] = pd.to_numeric(roads[col], errors="coerce")

disruptions["duration_hours"] = pd.to_numeric(
    disruptions["duration_hours"], errors="coerce"
)

disruptions["is_synthetic"] = pd.to_numeric(
    disruptions["is_synthetic"], errors="coerce"
)

# Check for invalid dates and numbers
datasets = {
    "Weather": weather,
    "Roads": roads,
    "Routes": routes,
    "Disruptions": disruptions
}

for name, df in datasets.items():
    print("\n", name)
    print("Rows:", len(df))
    print("Missing values:", df.isnull().sum().sum())
    print("Duplicate rows:", df.duplicated().sum())

# Validate weather
assert weather["observation_date"].notna().all(), "Invalid weather dates"
assert (weather["temperature_min"] <= weather["temperature_max"]).all(), "Invalid temperatures"
assert (weather[["precipitation_mm", "snowfall_cm", "wind_speed_max_kmh"]] >= 0).all().all(), "Negative weather values"
assert weather["location_id"].isin(locations["location_id"]).all(), "Unknown weather location"

# Validate roads
assert roads["osm_way_id"].is_unique, "Duplicate OSM IDs"
assert roads["osm_way_id"].notna().all(), "Missing OSM IDs"
assert roads["geometry"].notna().all(), "Missing road geometry"
assert (roads["coordinate_count"] > 0).all(), "Invalid coordinate count"

# Validate routes
assert routes["route_id"].is_unique, "Duplicate route IDs"
assert routes["route_id"].notna().all(), "Missing route IDs"
assert routes["origin_id"].isin(locations["location_id"]).all(), "Unknown route origin"
assert routes["destination_id"].isin(locations["location_id"]).all(), "Unknown route destination"
assert (routes["distance_km"] > 0).all(), "Invalid route distance"
assert (routes["duration_hours"] > 0).all(), "Invalid route duration"

# Validate disruptions
assert disruptions["event_start_date"].notna().all(), "Invalid event start date"
assert disruptions["event_end_date"].notna().all(), "Invalid event end date"
assert (
    disruptions["event_end_date"] >= disruptions["event_start_date"]
).all(), "Event ends before it starts"

assert disruptions["route_id"].isin(routes["route_id"]).all(), "Unknown disruption route"
assert disruptions["location_id"].isin(locations["location_id"]).all(), "Unknown disruption location"
assert (disruptions["duration_hours"] >= 0).all(), "Invalid event duration"
assert (disruptions["is_synthetic"] == 1).all(), "Unexpected synthetic flag"

# Check OSM geometry is valid JSON
for geometry in roads["geometry"]:
    json.loads(geometry)

# Save cleaned datasets
weather.to_csv("staging/cleaned/weather_clean.csv", index=False)
roads.to_csv("staging/cleaned/osm_roads_clean.csv", index=False)
routes.to_csv("staging/cleaned/routes_clean.csv", index=False)
disruptions.to_csv("staging/cleaned/disruptions_clean.csv", index=False)

print("\n================================")
print("ALL VALIDATION CHECKS PASSED")
print("CLEANED DATASETS SAVED")
print("================================")
