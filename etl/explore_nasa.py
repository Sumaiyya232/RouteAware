import pandas as pd

df = pd.read_csv("raw/incidents/nasa_glc.csv")
df["event_date"] = pd.to_datetime(df["event_date"], errors="coerce")
print("Overall date range:", df["event_date"].min(), "to", df["event_date"].max())

pk = df[df["country_name"].str.lower().str.contains("pakistan", na=False)]
print("\nPakistan rows:", len(pk))
print(pk["event_date"].dt.year.value_counts().sort_index())

# rough box around Gilgit, Hunza, Khunjerab and Chilas
box = pk[pk["latitude"].between(35.3, 37.1) & pk["longitude"].between(73.9, 75.6)]
print("\nRows in Gilgit-Hunza box:", len(box))
print(box["event_date"].dt.year.value_counts().sort_index())

recent = box[box["event_date"] >= "2021-01-01"]
print("\nIn box and 2021 or later:", len(recent))
print(box[["event_date", "event_title", "location_description", "landslide_trigger", "fatality_count"]]
      .sort_values("event_date").tail(15).to_string())
