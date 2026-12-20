
import os
import json
import time
import requests
import pandas as pd

from pathlib import Path
from datetime import datetime, timezone
from dotenv import load_dotenv


# -----------------------------------
# 1. LOAD API KEY
# -----------------------------------

load_dotenv()

API_KEY = os.getenv("ORS_API_KEY")

if not API_KEY:
    raise ValueError(
        "ORS_API_KEY not found. Check your .env file."
    )


# -----------------------------------
# 2. CREATE FOLDERS
# -----------------------------------

RAW = Path("raw/openrouteservice")
STAGING = Path("staging")

RAW.mkdir(parents=True, exist_ok=True)
STAGING.mkdir(parents=True, exist_ok=True)

URL = (
    "https://api.heigit.org/"
    "openrouteservice/v2/directions/driving-car"
)


# -----------------------------------
# 3. READ INPUT DATA
# -----------------------------------

locations = pd.read_csv("etl/locations.csv")
routes = pd.read_csv("etl/routes_routeaware.csv")

location_lookup = locations.set_index(
    "location_id"
).to_dict("index")

# Snapping radius in metres.
# These larger values are only for testing
# the two locations that previously failed.

snapping_radius = {
    "RA01": 350,   # Gilgit
    "RA02": 1000,  # Jaglot
    "RA03": 350,   # Aliabad
    "RA04": 350,   # Karimabad
    "RA05": 1800,  # Attabad Lake
    "RA06": 350,   # Passu
    "RA07": 350    # Khunjerab Pass
}

results = []
failures = []


# -----------------------------------
# 4. REQUEST EACH ROUTE
# -----------------------------------

for _, route in routes.iterrows():

    route_id = route["route_id"]
    origin_id = route["origin_id"]
    destination_id = route["destination_id"]

    origin = location_lookup[origin_id]
    destination = location_lookup[destination_id]

    route_name = route["route_name"]

    print(f"\nCalculating {route_name}...")

    # ORS expects longitude, latitude order
    coordinates = [
        [origin["lon"], origin["lat"]],
        [destination["lon"], destination["lat"]]
    ]

    # Set radius separately for each endpoint
    radiuses = [
        snapping_radius[origin_id],
        snapping_radius[destination_id]
    ]

    print("Origin snapping radius:", radiuses[0], "metres")
    print("Destination snapping radius:", radiuses[1], "metres")

    raw_file = RAW / f"{route_id}.json"

    try:

        # Reuse successful existing response
        if raw_file.exists():

            data = json.loads(raw_file.read_text())

            print("Using saved API response.")

        else:

            response = requests.post(
                URL,
                headers={
                    "Authorization": API_KEY,
                    "Content-Type": "application/json"
                },
                json={
                    "coordinates": coordinates,
                    "radiuses": radiuses,
                    "instructions": False,
                    "geometry": True
                },
                timeout=120
            )

            response.raise_for_status()

            data = response.json()

            # Save original API response
            raw_file.write_text(
                json.dumps(data, indent=2)
            )

            print("API response downloaded and saved.")

            time.sleep(2)

        # -----------------------------------
        # 5. EXTRACT ROUTE MEASUREMENTS
        # -----------------------------------

        route_data = data["routes"][0]
        summary = route_data["summary"]

        result = {
            "route_id": route_id,
            "route_name": route_name,
            "origin_id": origin_id,
            "destination_id": destination_id,

            "origin_snapping_radius_m": radiuses[0],
            "destination_snapping_radius_m": radiuses[1],

            "distance_m": summary["distance"],

            "distance_km": round(
                summary["distance"] / 1000, 3
            ),

            "duration_seconds": summary["duration"],

            "duration_minutes": round(
                summary["duration"] / 60, 2
            ),

            "duration_hours": round(
                summary["duration"] / 3600, 2
            ),

            "geometry": json.dumps(
                route_data.get("geometry")
            ),

            "source": "OpenRouteService",
            "profile": "driving-car",

            "collection_date": datetime.now(
                timezone.utc
            ).isoformat(),

            "status": "success"
        }

        results.append(result)

        print("Distance:", result["distance_km"], "km")

        print(
            "Estimated duration:",
            result["duration_hours"],
            "hours"
        )

    except Exception as error:

        print("\nRoute request failed:", error)

        http_response = getattr(error, "response", None)

        status_code = None
        response_details = None

        if http_response is not None:

            status_code = http_response.status_code
            response_details = http_response.text[:2000]

            print("HTTP status:", status_code)
            print("API response:", response_details)

        failures.append({
            "route_id": route_id,
            "route_name": route_name,
            "origin_id": origin_id,
            "destination_id": destination_id,
            "origin_snapping_radius_m": radiuses[0],
            "destination_snapping_radius_m": radiuses[1],
            "status_code": status_code,
            "error": str(error),
            "response_details": response_details
        })


# -----------------------------------
# 6. SAVE SUCCESSFUL RESULTS
# -----------------------------------

if results:

    df = pd.DataFrame(results)

    output = STAGING / "ors_routes.csv"

    df.to_csv(output, index=False)

    print("\n========== ROUTE IMPORT SUMMARY ==========")

    print("Successful routes:", len(df))

    print("\nRoute distances:")

    print(
        df[
            [
                "route_name",
                "distance_km",
                "duration_hours"
            ]
        ].to_string(index=False)
    )

    print("\nSaved:", output)

else:

    print("\nNo routes were successfully collected.")


# -----------------------------------
# 7. SAVE FAILED REQUESTS
# -----------------------------------

failure_output = STAGING / "ors_route_failures.csv"

if failures:

    failure_df = pd.DataFrame(failures)

    failure_df.to_csv(failure_output, index=False)

    print("\nFailed routes:", len(failures))
    print("Failure details:", failure_output)

else:

    # Remove old failure report if all routes now succeed
    if failure_output.exists():
        failure_output.unlink()

    print("\nAll routes were collected successfully!")


print("\nRoute collection finished.")
