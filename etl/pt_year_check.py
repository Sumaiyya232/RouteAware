import pandas as pd

df = pd.read_csv("staging/pamirtimes_all_urls.csv")
cand = pd.read_csv("staging/pamirtimes_candidates.csv")
for d in (df, cand):
    d["year"] = d["url"].str.extract(r"pamirtimes\.net/(\d{4})/")[0]

out = pd.DataFrame({
    "all_posts": df["year"].value_counts(),
    "slug_candidates": cand["year"].value_counts(),
}).fillna(0).astype(int).sort_index()
print(out.to_string())
