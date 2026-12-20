
import pandas as pd
import json
import math

locations = pd.read_csv("etl/locations.csv")
roads = pd.read_csv("staging/osm_roads.csv")

drivable_types = [
    "motorway", "trunk", "primary", "secondary",
    "tertiary", "unclassified", "residential",
    "living_street", "service", "road"
]


def nearest_point_on_segment(target_lat, target_lon, p1, p2):

    # Convert coordinates into approximate local kilometres
    scale_x = 111.32 * math.cos(math.radians(target_lat))
    scale_y = 111.32

    x1 = (p1[1] - target_lon) * scale_x
    y1 = (p1[0] - target_lat) * scale_y

    x2 = (p2[1] - target_lon) * scale_x
    y2 = (p2[0] - target_lat) * scale_y

    dx = x2 - x1
    dy = y2 - y1

    length_squared = dx * dx + dy * dy

    if length_squared == 0:
        t = 0
    else:
        t = -(x1 * dx + y1 * dy) / length_squared
        t = max(0, min(1, t))

    nearest_x = x1 + t * dx
    nearest_y = y1 + t * dy

    distance = math.sqrt(
        nearest_x ** 2 + nearest_y ** 2
    )

    nearest_lat = target_lat + nearest_y / scale_y
    nearest_lon = target_lon + nearest_x / scale_x

    return distance, nearest_lat, nearest_lon


problem_locations = ["Jaglot", "Attabad Lake"]

for location_name in problem_locations:

    location = locations[
        locations["name"] == location_name
    ].iloc[0]

    target_lat = location["lat"]
    target_lon = location["lon"]

    candidates = []

    for _, road in roads.iterrows():

        if road["highway_type"] not in drivable_types:
            continue

        try:
            geometry = json.loads(road["geometry"])

            points = []

            for point in geometry:

                if isinstance(point, dict):
                    points.append((point["lat"], point["lon"]))
                else:
                    points.append((point[1], point[0]))

            for i in range(len(points) - 1):

                distance, near_lat, near_lon = (
                    nearest_point_on_segment(
                        target_lat,
                        target_lon,
                        points[i],
                        points[i + 1]
                    )
                )

                candidates.append({
                    "road_name": road["road_name"],
                    "highway_type": road["highway_type"],
                    "distance_km": distance,
                    "latitude": near_lat,
                    "longitude": near_lon,
                    "osm_way_id": road["osm_way_id"]
                })

        except (ValueError, TypeError, KeyError, IndexError):
            continue

    candidates.sort(key=lambda x: x["distance_km"])

    print("\n====================================")
    print("LOCATION:", location_name)
    print("Original coordinates:", target_lat, target_lon)
    print("NEAREST ROAD SEGMENTS")
    print("====================================")

    shown_ways = set()
    count = 0

    for candidate in candidates:

        way_id = candidate["osm_way_id"]

        if way_id in shown_ways:
            continue

        shown_ways.add(way_id)

        print(
            f"OSM way: {way_id} | "
            f"Road: {candidate['road_name']} | "
            f"Type: {candidate['highway_type']} | "
            f"Distance: {candidate['distance_km']:.3f} km | "
            f"Nearest point: "
            f"{candidate['latitude']:.7f}, "
            f"{candidate['longitude']:.7f}"
        )

        count += 1

        if count == 30:
            break
