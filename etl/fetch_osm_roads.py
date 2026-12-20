
import json
import requests
import pandas as pd

from pathlib import Path
from datetime import datetime, timezone

# -----------------------------------
# 1. CREATE PROJECT FOLDERS
# -----------------------------------

RAW = Path("raw/osm")
STAGING = Path("staging")

RAW.mkdir(parents=True, exist_ok=True)
STAGING.mkdir(parents=True, exist_ok=True)

# -----------------------------------
# 2. OVERPASS API
# -----------------------------------

URL = "https://overpass-api.de/api/interpreter"

# Geographic area covering our selected locations.
# Format: south, west, north, east
SOUTH = 35.60
WEST = 74.20
NORTH = 36.95
EAST = 75.55

# Road categories relevant to vehicle travel
ROAD_TYPES = (
    "motorway|trunk|primary|secondary|tertiary|"
    "unclassified|residential|living_street|service|"
    "track|road"
)

query = f"""
[out:json][timeout:180];

way["highway"~"^({ROAD_TYPES})$"]
({SOUTH},{WEST},{NORTH},{EAST});

out geom;
"""

# -----------------------------------
# 3. REQUEST DATA
# -----------------------------------

print("Requesting road data from OpenStreetMap...")

response = requests.post(
    URL,
    data={"data": query},
    headers={
        "User-Agent": "RouteAware-University-Project/1.0"
    },
    timeout=240
)

response.raise_for_status()

data = response.json()

# -----------------------------------
# 4. SAVE ORIGINAL API RESPONSE
# -----------------------------------

raw_file = RAW / "roads_raw.json"

raw_file.write_text(
    json.dumps(data, indent=2)
)

print("Original API response saved.")

# -----------------------------------
# 5. EXTRACT ROAD INFORMATION
# -----------------------------------

roads = []

for element in data.get("elements", []):

    tags = element.get("tags", {})
    geometry = element.get("geometry", [])

    if not geometry:
        continue

    coordinates = [
        [point["lon"], point["lat"]]
        for point in geometry
    ]

    road = {
        "osm_way_id": element["id"],
        "road_name": tags.get("name"),
        "road_reference": tags.get("ref"),
        "highway_type": tags.get("highway"),
        "surface": tags.get("surface"),
        "smoothness": tags.get("smoothness"),
        "access": tags.get("access"),
        "motor_vehicle": tags.get("motor_vehicle"),
        "bridge": tags.get("bridge"),
        "tunnel": tags.get("tunnel"),
        "maxspeed": tags.get("maxspeed"),
        "lanes": tags.get("lanes"),
        "geometry": json.dumps(coordinates),
        "coordinate_count": len(coordinates),
        "source": "OpenStreetMap",
        "collection_date": datetime.now(
            timezone.utc
        ).isoformat()
    }

    roads.append(road)

# -----------------------------------
# 6. CONVERT TO DATAFRAME
# -----------------------------------

df = pd.DataFrame(roads)

if df.empty:
    raise ValueError(
        "No road records returned. Check the API response."
    )

# -----------------------------------
# 7. REMOVE DUPLICATE OSM WAYS
# -----------------------------------

df = df.drop_duplicates(
    subset=["osm_way_id"]
)

# -----------------------------------
# 8. SAVE STAGING DATASET
# -----------------------------------

output_file = STAGING / "osm_roads.csv"

df.to_csv(output_file, index=False)

# -----------------------------------
# 9. DATA QUALITY SUMMARY
# -----------------------------------

print("\n========== OSM IMPORT SUMMARY ==========")

print("Total road segments:", len(df))

print("\nRoad categories:")
print(df["highway_type"].value_counts())

print("\nRoad names available:")
print(df["road_name"].notna().sum())

print("\nSurface information available:")
print(df["surface"].notna().sum())

print("\nMissing values:")
print(df.isna().sum())

print("\nDuplicate OSM IDs:")
print(df["osm_way_id"].duplicated().sum())

print("\nOSM database timestamp:")
print(data.get("osm3s", {}).get("timestamp_osm_base"))

print("\nSaved raw response:", raw_file)
print("Saved staging data:", output_file)

print("\nFirst five records:")
print(
    df[
        [
            "osm_way_id",
            "road_name",
            "highway_type",
            "surface",
            "coordinate_count"
        ]
    ].head()
)
