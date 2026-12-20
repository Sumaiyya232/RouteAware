"""Vercel entry point: serves the RouteAware FastAPI backend as one Python function.

vercel.json rewrites every /api/... request here. FastAPI still sees the original
path (for example /api/kpis), so the existing routers work unchanged.
Database settings come from Vercel Environment Variables (DB_HOST, DB_USER, ...).
"""

import sys
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent.parent / "backend"
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.main import app  # noqa: E402  (FastAPI ASGI app picked up by Vercel)

__all__ = ["app"]
