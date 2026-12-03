"""Exercise the SQL dialect boundary without changing SQLite local behavior."""
from finpath.postgres_store import Row, postgres_sql
from finpath.query_templates import compile_query
from datetime import datetime, timezone


def test_postgres_sql_translates_only_approved_sqlite_constructs():
    assert postgres_sql("INSERT OR IGNORE INTO goals(user_id,payload) VALUES (?,?)") == (
        "INSERT INTO goals(user_id,payload) VALUES (%s,%s) ON CONFLICT DO NOTHING")
    assert postgres_sql("SELECT strftime('%Y-%m',occurred_at) FROM silver_reports WHERE user_id=?") == (
        "SELECT substring(occurred_at from 1 for 7) FROM silver_reports WHERE user_id=%s")
    assert postgres_sql("INSERT INTO goals(user_id,payload) VALUES (?,?) ON CONFLICT(user_id) "
                        "DO UPDATE SET payload=excluded.payload").count("ON CONFLICT") == 1
    row = Row((("user_id", "contest-user"), ("amount", 12000)))
    assert row[0] == row["user_id"] == "contest-user"
    assert row[1] == row["amount"] == 12000


def test_all_gold_templates_translate_for_postgres():
    now = datetime.now(timezone.utc)
    for metric in ("impact_score", "anomaly_level", "recovery_days",
                   "high_impact_rate_by_group", "high_anomaly_rate_by_group"):
        query = compile_query(metric, "all", 90, now, dataset="synthetic")
        for sql in (query.rows_sql, query.total_sql, query.scalar_sql, query.trend_sql, query.amount_sql):
            if sql:
                translated = postgres_sql(sql)
                assert "?" not in translated
                assert "strftime" not in translated
