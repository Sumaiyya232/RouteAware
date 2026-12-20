
import json
import time
import requests
import pandas as pd

from pathlib import Path

# Create folders
RAW = Path("raw/weather_routeaware")
STAGING = Path("staging")

RAW.mkdir(parents=True, exist_ok=True)
STAGING.mkdir(parents=True, exist_ok=True)

# Open-Meteo historical API
URL = "https://archive-api.open-meteo.com/v1/archive"

DAILY = (
    "temperature_2m_max,"
    "temperature_2m_min,"
    "precipitation_sum,"
    "snowfall_sum,"
    "wind_speed_10m_max"
)

START_DATE = "2021-01-01"
END_DATE = "2025-12-31"

# Read seven approved locations
locations = pd.read_csv("etl/locations.csv")

all_weather = []

for _, location in locations.iterrows():

    location_id = location["location_id"]
    location_name = location["name"]

    print(f"\nCollecting weather for {location_name}...")

    raw_file = RAW / f"{location_id}.json"

    if not raw_file.exists():

        params = {
            "latitude": location["lat"],
            "longitude": location["lon"],
            "start_date": START_DATE,
            "end_date": END_DATE,
            "daily": DAILY,
            "timezone": "Asia/Karachi"
        }

        response = requests.get(
            URL,
            params=params,
            timeout=120
        )

        response.raise_for_status()

        data = response.json()

        raw_file.write_text(json.dumps(data, indent=2))

        print("Downloaded raw response.")
        time.sleep(2)

    else:

        print("Using existing raw response.")
        data = json.loads(raw_file.read_text())

    df = pd.DataFrame(data["daily"])

    df["location_id"] = location_id
    df["location_name"] = location_name
    df["latitude"] = data.get("latitude")
    df["longitude"] = data.get("longitude")
    df["source"] = "Open-Meteo Historical Archive"

    all_weather.append(df)

    print("Records:", len(df))


# Combine all locations
weather = pd.concat(all_weather, ignore_index=True)

# Rename columns
weather = weather.rename(columns={
    "time": "observation_date",
    "temperature_2m_max": "temperature_max",
    "temperature_2m_min": "temperature_min",
    "precipitation_sum": "precipitation_mm",
    "snowfall_sum": "snowfall_cm",
    "wind_speed_10m_max": "wind_speed_max_kmh"
})

weather["observation_date"] = pd.to_datetime(
    weather["observation_date"]
)

weather = weather.sort_values(
    ["location_id", "observation_date"]
)

# Save combined dataset
output_file = STAGING / "weather_routeaware_daily.csv"
weather.to_csv(output_file, index=False)

# Data quality checks
print("\n========== WEATHER IMPORT SUMMARY ==========")

print("Total records:", len(weather))
print("Locations:", weather["location_id"].nunique())

print(
    "Date range:",
    weather["observation_date"].min(),
    "to",
    weather["observation_date"].max()
)

print("\nRecords per location:")
print(weather.groupby("location_name").size())

print("\nMissing values:")
print(weather.isna().sum())

print("\nDuplicate location-date records:")
print(
    weather.duplicated(
        subset=["location_id", "observation_date"]
    ).sum()
)

print("\nSaved:", output_file)
print("\nFirst five records:")
print(weather.head())
