"""Provision the restricted FinPath database login from an ignored local .env.

Run once from the repository root: py backend/scripts/provision_supabase.py
No credential or connection string is printed.
"""
import os
from pathlib import Path
import sys

import psycopg
from psycopg import sql


ROOT = Path(__file__).resolve().parents[2]
ROLE = "finpath_runtime"


def load_env(path: Path) -> None:
    if not path.is_file():
        raise RuntimeError("Missing ignored .env file")
    for line in path.read_text(encoding="utf-8").splitlines():
        if not line or line.lstrip().startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        os.environ.setdefault(key.strip(), value.strip().strip('"').strip("'"))


def main() -> None:
    load_env(ROOT / ".env")
    owner_url = os.environ.get("FINPATH_SUPABASE_ADMIN_URL", "")
    runtime_password = os.environ.get("FINPATH_RUNTIME_DB_PASSWORD", "")
    runtime_url = os.environ.get("FINPATH_DATABASE_URL", "")
    if not all((owner_url, runtime_password, runtime_url)):
        raise RuntimeError("Set FINPATH_SUPABASE_ADMIN_URL, FINPATH_RUNTIME_DB_PASSWORD and FINPATH_DATABASE_URL in .env")
    if not owner_url.startswith("postgresql://") or not runtime_url.startswith("postgresql://"):
        raise RuntimeError("Both database URLs must use postgresql://")
    if "sslmode=require" not in owner_url or "sslmode=require" not in runtime_url:
        raise RuntimeError("Both database URLs must set sslmode=require")

    with psycopg.connect(owner_url, connect_timeout=10) as db:
        exists = db.execute("SELECT 1 FROM pg_roles WHERE rolname = %s", (ROLE,)).fetchone()
        if not exists:
            db.execute(sql.SQL("CREATE ROLE {} LOGIN PASSWORD %s").format(sql.Identifier(ROLE)), (runtime_password,))
        else:
            # Do not rotate an existing credential implicitly.
            print("Runtime role exists; keeping its current password.")
        policies = db.execute("SELECT count(*) FROM pg_policies WHERE schemaname='finpath' AND policyname='runtime_access'").fetchone()[0]
        if policies == 0:
            db.execute((ROOT / "backend/migrations/003_runtime_role.sql").read_text(encoding="utf-8"))
        elif policies != 9:
            raise RuntimeError(f"Only {policies} of 9 runtime policies exist; inspect Supabase before retrying")

    with psycopg.connect(runtime_url, connect_timeout=10) as db:
        db.execute("SET LOCAL search_path = finpath, pg_catalog")
        revision = db.execute("SELECT silver_revision FROM medallion_state WHERE id=1").fetchone()
        if revision is None:
            raise RuntimeError("Runtime role cannot read finpath.medallion_state")
    print("Supabase runtime role and 9 RLS policies verified.")


if __name__ == "__main__":
    try:
        main()
    except (RuntimeError, psycopg.Error) as exc:
        print(f"Provisioning failed: {type(exc).__name__}", file=sys.stderr)
        sys.exit(1)
