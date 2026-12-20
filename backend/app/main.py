"""RouteAware Read-Only REST API (FastAPI)."""

import os
from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from .db import DatabaseError
from .routers import conditions, filters, kpis, meta, routes, weather

app = FastAPI(
    title="RouteAware Read-Only Analytics API",
    version="1.0.0",
    description="Read-only REST API serving the RouteAware MySQL/TiDB star-schema warehouse.",
)

origins_raw = os.getenv(
    "FRONTEND_ORIGINS",
    "http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173,http://127.0.0.1:4173",
)
# Browsers send origins without a trailing slash; tolerate "https://x.onrender.com/" in settings.
allowed_origins = [o.strip().rstrip("/") for o in origins_raw.split(",") if o.strip()]

# Optional regex, e.g. ^https://routeaware[a-z0-9-]*\.onrender\.com$ on Render, so the API keeps
# working even if Render adds a suffix to the site's URL. The API is read-only and sends no cookies.
origin_regex = (os.getenv("FRONTEND_ORIGIN_REGEX") or "").strip() or None

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_origin_regex=origin_regex,
    allow_credentials=False,
    allow_methods=["GET", "OPTIONS"],
    allow_headers=["Accept", "Content-Type"],
)


@app.exception_handler(DatabaseError)
async def database_error_handler(_request: Request, exc: DatabaseError):
    return JSONResponse(
        status_code=503,
        content={"error": {"code": "DATABASE_UNAVAILABLE", "message": str(exc)}},
    )


@app.exception_handler(HTTPException)
async def http_error_handler(_request: Request, exc: HTTPException):
    if isinstance(exc.detail, dict) and "code" in exc.detail and "message" in exc.detail:
        payload = {"error": exc.detail}
    else:
        payload = {"error": {"code": f"HTTP_{exc.status_code}", "message": str(exc.detail)}}
    return JSONResponse(status_code=exc.status_code, content=payload)


@app.get("/")
def root():
    return {
        "data": {
            "service": "RouteAware Read-Only Analytics API",
            "health": "/api/health",
            "docs": "/docs",
        },
        "meta": {"mode": "read-only"},
    }


@app.get("/api/health")
def health():
    return {"data": {"status": "ok"}, "meta": {"mode": "read-only"}}


app.include_router(filters.router)
app.include_router(kpis.router)
app.include_router(routes.router)
app.include_router(weather.router)
app.include_router(conditions.router)
app.include_router(meta.router)
