import time, requests, pandas as pd
import xml.etree.ElementTree as ET
from pathlib import Path

HEAD = {"User-Agent": "RouteAware-student-project (university DWBI course)"}
RAW = Path("raw/news/pamirtimes"); RAW.mkdir(parents=True, exist_ok=True)
Path("staging").mkdir(exist_ok=True)

def get(url, name):
    f = RAW / name
    if not f.exists():  # never re-download what we already have
        r = requests.get(url, headers=HEAD, timeout=60)
        r.raise_for_status()
        f.write_text(r.text)
        time.sleep(3)
    return f.read_text()

def parse(xml_text):
    root = ET.fromstring(xml_text.encode())
    out = []
    for el in root:
        loc = lastmod = None
        for c in el:
            tag = c.tag.split("}")[-1]
            if tag == "loc": loc = c.text.strip()
            elif tag == "lastmod": lastmod = c.text.strip()
        out.append((loc, lastmod))
    return out

index = parse(get("https://pamirtimes.net/sitemap_index.xml", "sitemap_index.xml"))
print("All sitemaps listed:", [u for u, _ in index])
post_maps = [u for u, _ in index if u and "post-sitemap" in u]
print("Post sitemaps:", len(post_maps))

rows = []
for u in post_maps:
    for loc, lm in parse(get(u, u.split("/")[-1])):
        rows.append({"url": loc, "lastmod": lm})
df = pd.DataFrame(rows)
df["lastmod"] = pd.to_datetime(df["lastmod"], errors="coerce", utc=True)
print("\nTotal article URLs:", len(df))
print("lastmod range:", df["lastmod"].min(), "to", df["lastmod"].max())

PLACES = ["gilgit", "hunza", "attabad", "karimabad", "gulmit", "passu", "sost",
          "khunjerab", "chilas", "nagar", "aliabad", "karakoram", "karakorum", "kkh"]
ROAD = ["road", "highway", "landslide", "landslip", "snow", "flood", "block",
        "closed", "closure", "reopen", "traffic", "glacier", "avalanche", "bridge"]
slug = df["url"].str.lower()
df["place_hit"] = slug.apply(lambda s: any(w in s for w in PLACES))
df["road_hit"] = slug.apply(lambda s: any(w in s for w in ROAD))
cand = df[df["place_hit"] & df["road_hit"]]
print("\nPlace AND road words in URL:", len(cand))
print(cand["lastmod"].dt.year.value_counts().sort_index())
print("\nSample candidate URLs:")
print(cand["url"].head(15).to_string())

df.to_csv("staging/pamirtimes_all_urls.csv", index=False)
cand.to_csv("staging/pamirtimes_candidates.csv", index=False)
