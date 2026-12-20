
import pandas as pd

files = {
    "Weather": "staging/weather_routeaware_daily.csv",
    "OSM Roads": "staging/osm_roads.csv",
    "Routes": "staging/ors_routes.csv",
    "Disruptions": "raw/road_disruptions/synthetic_road_disruptions.csv"
}

for name, path in files.items():

    print("\n" + "=" * 60)
    print(name.upper())
    print("=" * 60)

    df = pd.read_csv(path)

    print("Rows:", len(df))
    print("Columns:", len(df.columns))

    print("\nData types:")
    print(df.dtypes)

    print("\nMissing values:")
    print(df.isnull().sum())

    print("\nDuplicate rows:", df.duplicated().sum())

    print("\nFirst 5 rows:")
    print(df.head())

    print("\nUnique values:")
    for column in df.select_dtypes(include="object").columns:
        print(column, ":", df[column].nunique())
