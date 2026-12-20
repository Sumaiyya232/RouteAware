
import pandas as pd
import random
import os
from datetime import datetime, timedelta

# Keep results reproducible
random.seed(42)

# Read existing project data
locations = pd.read_csv("etl/locations.csv")
routes = pd.read_csv("etl/routes_routeaware.csv")

# Output folder
os.makedirs("raw/road_disruptions", exist_ok=True)

# Generation settings
TOTAL_RECORDS = 250
START_DATE = datetime(2021, 1, 1)
END_DATE = datetime(2025, 12, 31)

# Synthetic event categories
event_types = [
    "Landslide",
    "Heavy Rainfall",
    "Flooding",
    "Snowfall",
    "Rockfall",
    "Road Maintenance"
]

# Possible severity levels
severity_levels = ["Low", "Medium", "High"]

# Durations in hours
duration_ranges = {
    "Low": (1, 6),
    "Medium": (6, 24),
    "High": (24, 72)
}

# Generate an event type based on the month.
# These are simulated scenario assumptions, not real incident statistics.
def choose_event_type(month):

    if month in [12, 1, 2]:
        return random.choices(
            ["Snowfall", "Rockfall", "Road Maintenance", "Landslide"],
            weights=[50, 15, 20, 15]
        )[0]

    elif month in [3, 4, 5]:
        return random.choices(
            ["Landslide", "Heavy Rainfall", "Rockfall", "Road Maintenance"],
            weights=[30, 25, 20, 25]
        )[0]

    elif month in [6, 7, 8, 9]:
        return random.choices(
            ["Landslide", "Heavy Rainfall", "Flooding", "Rockfall"],
            weights=[30, 25, 30, 15]
        )[0]

    else:
        return random.choice(event_types)


# Generate a severity level
def choose_severity():
    return random.choices(
        severity_levels,
        weights=[35, 45, 20]
    )[0]


# Generate road status based on severity
def choose_road_status(severity):

    if severity == "Low":
        return random.choice(["Open", "Delayed"])

    elif severity == "Medium":
        return random.choice(["Delayed", "Partially Open"])

    else:
        return random.choice(["Partially Open", "Closed"])


# Generate a random date
def generate_date():

    days = (END_DATE - START_DATE).days

    return START_DATE + timedelta(
        days=random.randint(0, days)
    )


# Prepare generated records
generated_records = []

for i in range(TOTAL_RECORDS):

    # Select a route
    route = routes.iloc[random.randrange(len(routes))]

    route_id = route["route_id"]

    # Select one endpoint of the selected route
    location_id = random.choice([
        route["origin_id"],
        route["destination_id"]
    ])

    # Find location name
    location = locations[
        locations["location_id"] == location_id
    ].iloc[0]

    location_name = location["name"]

    # Generate event date and details
    start_date = generate_date()

    event_type = choose_event_type(start_date.month)

    severity = choose_severity()

    road_status = choose_road_status(severity)

    min_duration, max_duration = duration_ranges[severity]

    duration = random.randint(min_duration, max_duration)

    end_date = start_date + timedelta(hours=duration)

    # Create a description
    description = (
        f"Simulated {event_type.lower()} scenario affecting "
        f"the road section near {location_name}."
    )

    generated_records.append({

        "event_id": f"SYN{i + 1:04d}",

        "route_id": route_id,
        "route_name": route["route_name"],

        "location_id": location_id,
        "location_name": location_name,

        "event_start_date": start_date.strftime("%Y-%m-%d %H:%M:%S"),
        "event_end_date": end_date.strftime("%Y-%m-%d %H:%M:%S"),

        "disruption_type": event_type,
        "severity": severity,
        "road_status": road_status,

        "duration_hours": duration,

        "description": description,

        "source_type": "Synthetic",
        "is_synthetic": 1,
        "generation_method": "Python random simulation"
    })


# Convert records into a DataFrame
df = pd.DataFrame(generated_records)

# Save generated dataset
output_path = "raw/road_disruptions/synthetic_road_disruptions.csv"

df.to_csv(output_path, index=False)


# Display generation summary
print("\n========== GENERATION SUMMARY ==========")

print("Total records:", len(df))

print("\nRecords by disruption type:")
print(df["disruption_type"].value_counts())

print("\nRecords by severity:")
print(df["severity"].value_counts())

print("\nRecords by location:")
print(df["location_name"].value_counts())

print("\nRecords by year:")
print(pd.to_datetime(df["event_start_date"]).dt.year.value_counts().sort_index())

print("\nSynthetic labels:")
print(df["is_synthetic"].value_counts())

print("\nSaved to:", output_path)

print("\nFirst five records:")
print(df.head().to_string(index=False))
