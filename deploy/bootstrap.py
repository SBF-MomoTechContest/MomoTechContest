"""Verify pinned model files and start the single-worker API."""
import hashlib
import json
import os
from pathlib import Path
import subprocess
import sys
import urllib.request


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def ensure_models() -> None:
    directory = Path(os.environ.get("FINPATH_MODEL_DIR", "/app/models"))
    manifest_path = Path(os.environ.get("FINPATH_MODEL_MANIFEST_PATH", "/app/models/manifest.json"))
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    directory.mkdir(parents=True, exist_ok=True)
    for filename, key in (("behavior.joblib", "FINPATH_BEHAVIOR_MODEL_URL"),
                          ("forecast.joblib", "FINPATH_FORECAST_MODEL_URL")):
        expected = manifest["files"][filename]["sha256"]
        destination = directory / filename
        if destination.is_file() and sha256(destination) == expected:
            continue
        url = os.environ.get(key, "")
        if not url.startswith("https://"):
            raise RuntimeError(f"Missing valid HTTPS URL for {filename}; set {key}")
        pending = directory / (filename + ".pending")
        try:
            request = urllib.request.Request(url, headers={"User-Agent": "FinPath-Deploy/1"})
            with urllib.request.urlopen(request, timeout=90) as response, pending.open("wb") as output:
                if response.geturl().split(":", 1)[0] != "https":
                    raise RuntimeError("Model download redirected away from HTTPS")
                while chunk := response.read(1024 * 1024):
                    output.write(chunk)
            if sha256(pending) != expected:
                raise RuntimeError(f"Checksum mismatch for {filename}")
            pending.replace(destination)
        finally:
            pending.unlink(missing_ok=True)


def seed_contest_data() -> None:
    # Startup seeding is intentionally opt-in for production deployments.
    if os.environ.get("FINPATH_ALLOW_STARTUP_SEED", "").lower() != "true":
        return
    if os.environ.get("FINPATH_SEED_DEMO", "").lower() != "true":
        return
    database_url = os.environ.get("FINPATH_DATABASE_URL")
    db_path = Path(os.environ["FINPATH_DB_PATH"])
    marker = db_path.parent / ".contest-seed-v1"
    from finpath.medallion import ensure_default_definitions
    from finpath.postgres_store import PostgresStore
    from finpath.store import SQLiteStore

    store = PostgresStore(database_url) if database_url else SQLiteStore(str(db_path))
    if database_url:
        with store._connect() as db:
            if db.execute("SELECT name FROM seed_state WHERE name='contest-v1'").fetchone():
                return
    elif marker.exists():
        return
    ensure_default_definitions(store)
    for script in ("seed_demo_history.py", "seed_admin_cohort.py"):
        subprocess.run([sys.executable, f"/app/backend/scripts/{script}", "--db", str(db_path)], check=True)
    if database_url:
        with store._connect() as db:
            db.execute("INSERT INTO seed_state(name) VALUES ('contest-v1') ON CONFLICT DO NOTHING")
    else:
        marker.write_text("seeded\n", encoding="utf-8")


if __name__ == "__main__":
    if os.environ.get("FINPATH_REQUIRE_POSTGRES") == "true" and not os.environ.get("FINPATH_DATABASE_URL"):
        raise RuntimeError("FINPATH_DATABASE_URL is required for this deployment")
    ensure_models()
    seed_contest_data()
    port = os.environ.get("PORT", "8080")
    os.execvp("uvicorn", ["uvicorn", "finpath.serve:app", "--host", "0.0.0.0", "--port", port, "--workers", "1"])
