# Put RouteAware online with Render (free)

You'll end up with two free Render services, both described in `render.yaml`:

| Service | What it is | Address (usually) |
| :--- | :--- | :--- |
| `routeaware` | the website (React static site) | `https://routeaware.onrender.com` |
| `routeaware-api` | the FastAPI backend | `https://routeaware-api.onrender.com` |

Your database stays on **TiDB Cloud**. Your database password is typed into Render's website only. It is never put in GitHub or in any file.

---

## Step 0: Before you start

1. Copy your **old** `backend\.env` (the one with your TiDB details) into this new project's `backend` folder. You need it to run the app on your own computer, and it has the values Render will ask for in Step 2. It is **not** included in the zip on purpose.
2. Optional: if you exported the Power BI PDF, put it in `frontend\public\powerbi\` now so it goes online too.

## Step 1: Put the project on GitHub (with GitHub Desktop)

1. Install **GitHub Desktop** from desktop.github.com and sign in with your GitHub account.
2. Choose **File → Add local repository…** and pick your `routeaware` folder. If it says "this directory does not appear to be a Git repository", click **create a repository** and then **Create repository**.
3. On the left you'll see the changed files. **Check that no `.env` file is in the list** (only `.env.example` should appear). The project's `.gitignore` hides `.env`, `node_modules` and `dist` automatically.
4. Type a summary such as `First upload` and click **Commit to main**.
5. Click **Publish repository**. Keeping it **Private** is fine.

## Step 2: Create both services on Render

1. Go to **render.com** → **Get Started** → **sign up with GitHub**.
2. In the Render dashboard click **New +** → **Blueprint**.
3. Connect your GitHub account if asked, then pick your `routeaware` repository → **Connect**.
4. Render reads `render.yaml` and shows the two services. It then asks for the values it doesn't know. Copy each one from your `backend\.env` file:

   | Render asks for | Copy this line from `backend\.env` |
   | :--- | :--- |
   | `DB_HOST` | the value after `DB_HOST=` (looks like `gateway01.xxx.prod.aws.tidbcloud.com`) |
   | `DB_USER` | the value after `DB_USER=` (looks like `xxxxxxxx.root`) |
   | `DB_PASSWORD` | the value after `DB_PASSWORD=` ← **your database password goes here** |
   | `DB_DATABASE` | the value after `DB_DATABASE=` |

   Paste only the value, without the `DB_PASSWORD=` part, quotes or spaces.
5. Click **Apply**. Render builds both services, which takes about 3–8 minutes the first time.

> Need to change the password later? Open **routeaware-api → Environment**, edit `DB_PASSWORD`, then click **Save, rebuild, and deploy**.

## Step 3: Check it works

1. Open **routeaware-api** in the dashboard. Its address is near the top. Add `/api/health` to it, for example `https://routeaware-api.onrender.com/api/health`. You should see `"status":"ok"`.
   For a database check, try `/api/kpis`. It should show numbers.
2. Open **routeaware**'s address. That's your website.

### If the website says "Backend API not connected"

- **First visit after a break?** Free Render services go to sleep after 15 minutes without visitors, and waking up takes about a minute. Wait, then click **Retry**.
- **Is the API address different?** If Render gave the API another address (for example `routeaware-api-ab12.onrender.com`), open **routeaware → Environment**, set `VITE_API_BASE_URL` to that address, then **Save, rebuild, and deploy**.
- **`/api/kpis` says DATABASE_UNAVAILABLE?** One of the four DB values is wrong. Re-check them in **routeaware-api → Environment**. In TiDB Cloud, also make sure the cluster's public endpoint is allowed to accept connections from anywhere.

## Updating the site later

Change files on your computer, then in GitHub Desktop click **Commit to main** → **Push origin**. Render redeploys both services automatically.

## Good to know

- The free plan is fine for a university demo. Expect the first page load after a quiet period to be slow while the API wakes up.
- `render.yaml` holds no secrets. The four DB values live only in Render's Environment settings.
- Running the app locally still works exactly as before, as described in `README.md`.
