"""Create ignored local credentials and enable the integrated demo."""
from pathlib import Path
import secrets
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from finpath.auth import password_hash  # noqa: E402


root = Path(__file__).resolve().parents[2]
path = root / ".env"
lines = path.read_text(encoding="utf-8").splitlines() if path.exists() else []
existing = {line.split("=", 1)[0].strip() for line in lines if "=" in line and not line.lstrip().startswith("#")}
updates = {
    "VITE_API_BASE_URL": "/api",
    "VITE_USE_MOCK": "false",
    "VITE_REQUIRE_LOGIN": "true",
    "BACKEND_URL": "http://localhost:8000",
    "FINPATH_ML_ENABLED": "true",
    "FINPATH_MODEL_DIR": "deploy/model_artifacts",
    "FINPATH_MODEL_MANIFEST_PATH": "deploy/model_artifacts/manifest.json",
    "FINPATH_AUTH_SECRET": secrets.token_urlsafe(48),
    "FINPATH_USER_IDENTIFIER": "0900000000",
    "FINPATH_ADMIN_IDENTIFIER": "admin@contest.local",
}
user_password = secrets.token_urlsafe(12)
admin_password = secrets.token_urlsafe(12)
updates["FINPATH_USER_PASSWORD_HASH"] = password_hash(user_password)
updates["FINPATH_ADMIN_PASSWORD_HASH"] = password_hash(admin_password)
lines = ["VITE_USE_MOCK=false" if line.startswith("VITE_USE_MOCK=") else line for line in lines]
with path.open("w", encoding="utf-8") as handle:
    handle.write("\n".join(lines) + "\n")
    for name, value in updates.items():
        if name not in existing:
            handle.write(f"{name}={value}\n")
print("Local demo credentials created only if missing. Existing values were kept.")
if "FINPATH_USER_PASSWORD_HASH" not in existing:
    print("USER 0900000000 /", user_password)
if "FINPATH_ADMIN_PASSWORD_HASH" not in existing:
    print("ADMIN admin@contest.local /", admin_password)
