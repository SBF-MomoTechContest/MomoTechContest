-- Dedicated contest runtime schema. Run in a fresh SBF Supabase project as database owner.
-- The API uses a separate login granted access to this schema; never expose it to the browser.
BEGIN;
CREATE SCHEMA IF NOT EXISTS finpath;
REVOKE ALL ON SCHEMA finpath FROM PUBLIC;

CREATE TABLE IF NOT EXISTS finpath.bronze_events (
    id text PRIMARY KEY, user_id text NOT NULL, source text NOT NULL,
    source_event_key text NOT NULL, received_at text NOT NULL,
    normalized_payload text NOT NULL, UNIQUE(user_id, source_event_key)
);
CREATE TABLE IF NOT EXISTS finpath.transactions (
    id text PRIMARY KEY, user_id text NOT NULL, amount bigint NOT NULL CHECK(amount > 0),
    direction text NOT NULL CHECK(direction IN ('in','out')),
    occurred_at text NOT NULL, source text NOT NULL,
    parse_confidence double precision NOT NULL CHECK(parse_confidence BETWEEN 0 AND 1),
    idempotency_key text NOT NULL, UNIQUE(user_id, idempotency_key)
);
CREATE INDEX IF NOT EXISTS idx_transactions_user_time
    ON finpath.transactions(user_id, occurred_at DESC);
CREATE TABLE IF NOT EXISTS finpath.goals (user_id text PRIMARY KEY, payload text NOT NULL);
CREATE TABLE IF NOT EXISTS finpath.silver_reports (
    report_id text PRIMARY KEY, user_id text NOT NULL, occurred_at text NOT NULL,
    amount bigint NOT NULL CHECK(amount > 0), recovery_days integer,
    anomaly_level text, has_goal integer NOT NULL CHECK(has_goal IN (0,1)),
    model_version text NOT NULL, impact_score double precision
);
CREATE INDEX IF NOT EXISTS idx_silver_reports_time ON finpath.silver_reports(occurred_at);
CREATE TABLE IF NOT EXISTS finpath.gold_definitions (
    id text PRIMARY KEY, owner_id text NOT NULL, kind text NOT NULL,
    plan_json text NOT NULL, template_id text NOT NULL, template_version text NOT NULL,
    created_at text NOT NULL
);
CREATE TABLE IF NOT EXISTS finpath.gold_snapshots (
    definition_id text PRIMARY KEY REFERENCES finpath.gold_definitions(id),
    source_revision bigint NOT NULL, built_at text NOT NULL, payload_json text NOT NULL
);
CREATE TABLE IF NOT EXISTS finpath.medallion_state (
    id integer PRIMARY KEY CHECK(id=1), silver_revision bigint NOT NULL,
    admin_demo_mode integer NOT NULL DEFAULT 0 CHECK(admin_demo_mode IN (0,1))
);
INSERT INTO finpath.medallion_state(id,silver_revision) VALUES (1,0) ON CONFLICT DO NOTHING;
CREATE TABLE IF NOT EXISTS finpath.dashboard_drafts (
    id text PRIMARY KEY, owner_id text NOT NULL, plan_json text NOT NULL, expires_at text NOT NULL
);
CREATE TABLE IF NOT EXISTS finpath.seed_state (
    name text PRIMARY KEY, completed_at timestamptz NOT NULL DEFAULT now()
);

-- Supabase's REST API exposes only selected schemas. Keep finpath out of exposed schemas.
-- Provision a dedicated LOGIN role with a secret password outside this migration, then grant:
-- GRANT USAGE ON SCHEMA finpath TO finpath_runtime;
-- GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA finpath TO finpath_runtime;
COMMIT;
