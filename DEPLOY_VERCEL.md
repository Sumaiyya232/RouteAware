# Put RouteAware online with Vercel (free, no card)

Everything runs as **one Vercel project**:
- the website (React) is served from Vercel's CDN, and
- the FastAPI backend runs as a Vercel Python function at **`/api/...` on the same address**.

Because both are on the same address, there is no API URL to configure. Your database stays on **TiDB Cloud**. Your database password goes into Vercel's settings only, never into GitHub.

---

## Part A: Update your GitHub repo (about 2 minutes)

1. Unzip **`routeaware-vercel-changes.zip`**. Inside is a folder called `routeaware`.
2. Open that folder, select **everything inside it** (Ctrl + A) and copy it (Ctrl + C).
3. Open your RouteAware folder on your Desktop (the one GitHub Desktop uses) and paste (Ctrl + V). When Windows asks, choose **Replace the files in the destination**.
4. Optional tidy-up: delete `render.yaml` and `DEPLOY_RENDER.md` from that folder, because Render isn't used any more.
5. Open **GitHub Desktop**. You'll see the changed files on the left.
   - Check that **no `.env` file** is in the list.
   - Type `Switch to Vercel` in the Summary box, click **Commit to main**, then click **Push origin** at the top.

## Part B: Create the Vercel project (about 5 minutes)

1. Go to **vercel.com** and click **Sign Up**. Choose **Hobby** (free), then **Continue with GitHub**. Use the GitHub account that owns the RouteAware repo. No card is needed.
2. On the dashboard click **Add New… → Project**.
3. Find **RouteAware** in the list and click **Import**.
   *Not in the list?* Click **Adjust GitHub App Permissions**, allow access to the RouteAware repository, and come back.
4. On the **Configure Project** screen:
   - **Framework Preset**: leave it as it is. The project's `vercel.json` takes care of it.
   - **Root Directory**: leave it as `./`.
   - Open **Environment Variables**. This is where your database details go.
5. Add your database details. The easiest way is to open your **`backend\.env`** file in Notepad, select everything (Ctrl + A), copy it, and paste it into the first **Key** box. Vercel fills in all the lines at once.
   Afterwards, make sure these six exist with the right values:

   | Key | Value |
   | :--- | :--- |
   | `DB_HOST` | your TiDB host (looks like `gateway01.xxx.prod.aws.tidbcloud.com`) |
   | `DB_PORT` | `4000` |
   | `DB_USER` | your TiDB user (looks like `xxxxxxxx.root`) |
   | `DB_PASSWORD` | **your TiDB password** |
   | `DB_DATABASE` | your database name |
   | `DB_SSL_CA` | `auto` |

6. Click **Deploy** and wait about 1–3 minutes until you see the confetti 🎉.

## Part C: Check it works

1. Click **Continue to Dashboard** and then the **Visit** button (or the address under *Domains*, such as `https://routeaware-xxxx.vercel.app`).
2. Add `/api/health` to the end of the address. You should see `"status":"ok"`.
3. Try `/api/kpis`. You should see numbers from your database.
4. Go back to the main address. The dashboard, maps, Power BI page and Mochi should all work. 🐱

## If something goes wrong

| What you see | What to do |
| :--- | :--- |
| `/api/kpis` says **DATABASE_UNAVAILABLE** | A database value is wrong. Go to **Settings → Environment Variables**, fix it, then open **Deployments**, click the **⋯** menu on the newest one, and choose **Redeploy**. Variables only take effect after a redeploy. |
| The site says **Backend API not connected** | Open `/api/health` first. If that fails, check **Deployments → newest → Logs** for a red error and send it to me. |
| Build failed | Open the failed deployment and copy the first red error line. |

## Updating the site later

Change files on your computer, then in GitHub Desktop click **Commit to main** → **Push origin**. Vercel redeploys by itself within a minute or two.

## Running on your own computer

Nothing changes. Run the backend with `py -m uvicorn app.main:app --port 8000` in the `backend` folder and the website with `npm run dev` in `frontend`.
