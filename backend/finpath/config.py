"""Load local backend settings without overriding process environment variables."""
import os
from pathlib import Path


ENV_KEYS = frozenset({
    "FINPATH_AUTH_SECRET", "FINPATH_USER_IDENTIFIER", "FINPATH_USER_PASSWORD_HASH",
    "FINPATH_ADMIN_IDENTIFIER", "FINPATH_ADMIN_PASSWORD_HASH",
    "FINPATH_PROMPT_API_KEY", "FINPATH_PROMPT_MODEL",
    "FINPATH_SQL_API_KEY", "FINPATH_SQL_MODEL",
    "FINPATH_DESIGN_API_KEY", "FINPATH_DESIGN_MODEL",
    "FINPATH_REPORT_API_KEY", "FINPATH_REPORT_MODEL",
    "FINPATH_LLM_API_KEY", "FINPATH_LLM_MODEL",
    "FINPATH_COPY_API_KEY", "FINPATH_COPY_MODEL", "FINPATH_DB_PATH",
    "FINPATH_ML_ENABLED", "FINPATH_BEHAVIOR_MODEL_PATH", "FINPATH_FORECAST_MODEL_PATH",
    "FINPATH_MODEL_DIR", "FINPATH_MODEL_MANIFEST_PATH",
    "FINPATH_DATABASE_URL",
})


def load_local_env() -> None:
    env_path = Path(__file__).resolve().parents[2] / ".env"
    if not env_path.is_file():
        return
    for raw_line in env_path.read_text(encoding="utf-8-sig").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        name, value = line.split("=", 1)
        name, value = name.strip(), value.strip()
        if name not in ENV_KEYS or not value:
            continue
        if len(value) >= 2 and value[0] == value[-1] and value[0] in ("'", '"'):
            value = value[1:-1]
        os.environ.setdefault(name, value)
