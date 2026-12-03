"""Single-origin production entry point for the built web app and API."""
import os
from pathlib import Path

from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from starlette.exceptions import HTTPException

from .api import app as api


class SPAFiles(StaticFiles):
    async def get_response(self, path, scope):
        try:
            return await super().get_response(path, scope)
        except HTTPException as exc:
            if exc.status_code != 404 or Path(path).suffix:
                raise
            return await super().get_response("index.html", scope)


app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)
app.mount("/api", api)
web_root = Path(os.getenv("FINPATH_WEB_DIST", Path(__file__).resolve().parents[2] / "frontend" / "dist"))
if not (web_root / "index.html").is_file():
    raise RuntimeError(f"Frontend build missing: {web_root / 'index.html'}")
app.mount("/", SPAFiles(directory=str(web_root), html=True), name="web")
