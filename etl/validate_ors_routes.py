
import json
import pandas as pd
import polyline

from pathlib import Path


# -----------------------------------
# 1. READ DATA
# -----------------------------------

routes = pd.read_csv("staging/ors_routes.csv")
locations = pd.read_csv("etl/locations.csv")

location_lookup = locations.set_index(
    "location_id"
).to_dict("index")


# -----------------------------------
# 2. VALIDATE ROUTE ENDPOINTS
# -----------------------------------

print("\n========== ORS ROUTE VALIDATION ==========\n")

for _, route in routes.iterrows():

    route_id = route["route_id"]

    raw_file = Path(
        f"raw/openrouteservice/{route_id}.json"
    )

    data = json.loads(raw_file.read_text())

    route_data = data["routes"][0]

    encoded_geometry = route_data["geometry"]

    # Decode ORS encoded polyline
    coordinates = polyline.decode(encoded_geometry)

    first_point = coordinates[0]
    last_point = coordinates[-1]

    origin = location_lookup[route["origin_id"]]
    destination = location_lookup[route["destination_id"]]

    print("-----------------------------------")
    print("Route:", route["route_name"])

    print(
        "Original origin:",
        origin["lat"],
        origin["lon"]
    )

    print(
        "Returned starting point:",
        first_point[0],
        first_point[1]
    )

    print(
        "Original destination:",
        destination["lat"],
        destination["lon"]
    )

    print(
        "Returned ending point:",
        last_point[0],
        last_point[1]
    )

    print(
        "Distance:",
        route["distance_km"],
        "km"
    )

print("\nValidation inspection complete.")
