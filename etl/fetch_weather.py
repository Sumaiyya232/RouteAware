import json, time, requests, pandas as pd
from pathlib import Path

RAW = Path("raw/weather"); RAW.mkdir(parents=True, exist_ok=True)
Path("staging").mkdir(exist_ok=True)
URL = "https://archive-api.open-meteo.com/v1/archive"
DAILY = "temperature_2m_max,temperature_2m_min,precipitation_sum,snowfall_sum,wind_speed_10m_max"

locs = pd.read_csv("etl/locations.csv")
frames = []
for _, r in locs.iterrows():
    f = RAW / f"{r.location_id}.json"
    if not f.exists():  # never re-call for data we already have
        resp = requests.get(URL, params={
            "latitude": r.lat, "longitude": r.lon,
            "start_date": "2021-01-01", "end_date": "2025-12-31",
            "daily": DAILY, "timezone": "Asia/Karachi"}, timeout=60)
        resp.raise_for_status()
        f.write_text(resp.text)
        time.sleep(3)
    data = json.loads(f.read_text())
    df = pd.DataFrame(data["daily"])
    df["location_id"] = r.location_id
    df["source"] = "open-meteo-archive"
    frames.append(df)

out = pd.concat(frames, ignore_index=True)
out.to_csv("staging/weather_daily.csv", index=False)
print(out.shape); print(out.head()); print(out.isna().sum())
