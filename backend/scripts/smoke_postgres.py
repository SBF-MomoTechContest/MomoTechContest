"""Run every approved Gold query against the configured Supabase runtime role."""
from datetime import datetime, timezone
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from finpath.postgres_store import PostgresStore  # noqa: E402
from finpath.query_templates import METRICS, compile_query  # noqa: E402


def main() -> None:
    env_path = Path(__file__).resolve().parents[2] / ".env"
    values = dict(line.split("=", 1) for line in env_path.read_text(encoding="utf-8").splitlines()
                  if "=" in line and not line.lstrip().startswith("#"))
    store = PostgresStore(values["FINPATH_DATABASE_URL"])
    count = 0
    with store._connect() as db:
        for metric in METRICS:
            for dataset in ("live", "synthetic"):
                query = compile_query(metric, "all", 90, datetime.now(timezone.utc), dataset=dataset)
                for statement in (query.rows_sql, query.total_sql, query.scalar_sql,
                                  query.trend_sql, query.amount_sql):
                    if statement:
                        db.execute(statement, query.parameters).fetchall()
                        count += 1
    print(f"Gold SQL queries passed: {count}")


if __name__ == "__main__":
    main()
