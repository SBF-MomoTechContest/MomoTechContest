-- Run as a dedicated migration owner on PostgreSQL 16+ in a fresh database.
-- Runtime login roles are provisioned separately and granted exactly one NOLOGIN role.
BEGIN;
CREATE ROLE fp_ingest NOLOGIN NOSUPERUSER NOBYPASSRLS;
CREATE ROLE fp_user_api NOLOGIN NOSUPERUSER NOBYPASSRLS;
CREATE ROLE fp_analysis NOLOGIN NOSUPERUSER NOBYPASSRLS;
CREATE ROLE fp_gold_builder NOLOGIN NOSUPERUSER NOBYPASSRLS;
CREATE ROLE fp_admin_reader NOLOGIN NOSUPERUSER NOBYPASSRLS;

REVOKE CREATE ON SCHEMA public FROM PUBLIC;
CREATE SCHEMA bronze;
CREATE SCHEMA silver;
CREATE SCHEMA gold;
REVOKE ALL ON SCHEMA bronze, silver, gold FROM PUBLIC;
GRANT USAGE ON SCHEMA bronze TO fp_ingest;
GRANT USAGE ON SCHEMA silver TO fp_ingest, fp_user_api, fp_analysis, fp_gold_builder;
GRANT USAGE ON SCHEMA gold TO fp_gold_builder, fp_admin_reader;

CREATE TABLE bronze.ingest_event (
    id uuid PRIMARY KEY,
    user_id uuid NOT NULL,
    source text NOT NULL,
    source_event_key text NOT NULL,
    received_at timestamptz NOT NULL DEFAULT now(),
    parsed_payload jsonb NOT NULL CHECK (
        jsonb_typeof(parsed_payload)='object' AND
        parsed_payload ?& ARRAY['amount','direction','occurred_at','parse_confidence'] AND
        (parsed_payload - 'amount' - 'direction' - 'occurred_at' - 'parse_confidence') = '{}'::jsonb
    ),
    parser_version text NOT NULL,
    payload_sha256 text NOT NULL CHECK (payload_sha256 ~ '^[0-9a-f]{64}$'),
    UNIQUE (user_id, source, source_event_key),
    UNIQUE (id, user_id)
);
COMMENT ON COLUMN bronze.ingest_event.parsed_payload IS 'Minimal parsed fields only; never raw notification text, OTP, bank credential or free-form message.';

CREATE TABLE silver.transaction_event (
    id uuid PRIMARY KEY,
    user_id uuid NOT NULL,
    bronze_event_id uuid NOT NULL UNIQUE,
    amount_minor bigint NOT NULL CHECK (amount_minor > 0),
    currency_code varchar(16) NOT NULL,
    direction text NOT NULL CHECK (direction IN ('in','out')),
    occurred_at timestamptz NOT NULL,
    source text NOT NULL,
    parse_confidence numeric(4,3) NOT NULL CHECK (parse_confidence BETWEEN 0 AND 1),
    created_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (id, user_id),
    FOREIGN KEY (bronze_event_id,user_id) REFERENCES bronze.ingest_event(id,user_id)
);
CREATE INDEX transaction_user_time_idx ON silver.transaction_event(user_id, occurred_at DESC);

CREATE TABLE silver.goal (
    id uuid PRIMARY KEY,
    user_id uuid NOT NULL,
    name text NOT NULL CHECK (length(name) BETWEEN 1 AND 120),
    target_amount_minor bigint NOT NULL CHECK (target_amount_minor > 0),
    currency_code varchar(16) NOT NULL,
    target_date date NOT NULL,
    opening_progress_minor bigint CHECK (opening_progress_minor >= 0),
    updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX goal_user_idx ON silver.goal(user_id);

CREATE TABLE silver.consent (
    user_id uuid NOT NULL,
    source text NOT NULL,
    scope jsonb NOT NULL,
    granted_at timestamptz NOT NULL,
    revoked_at timestamptz,
    PRIMARY KEY (user_id, source),
    CHECK (revoked_at IS NULL OR revoked_at >= granted_at)
);
CREATE TABLE silver.scenario (
    id uuid PRIMARY KEY,
    user_id uuid NOT NULL,
    candidate_payload jsonb NOT NULL,
    goal_id uuid,
    created_at timestamptz NOT NULL DEFAULT now(),
    expires_at timestamptz NOT NULL,
    CHECK (expires_at > created_at)
);
ALTER TABLE silver.goal ADD CONSTRAINT goal_id_user_unique UNIQUE (id,user_id);
ALTER TABLE silver.scenario ADD CONSTRAINT scenario_goal_user_fk
    FOREIGN KEY (goal_id,user_id) REFERENCES silver.goal(id,user_id);
CREATE INDEX scenario_user_idx ON silver.scenario(user_id,expires_at);

CREATE TABLE silver.report (
    id uuid PRIMARY KEY,
    user_id uuid NOT NULL,
    transaction_id uuid NOT NULL,
    status text NOT NULL CHECK (status IN ('ready','insufficient_data')),
    model_version text NOT NULL,
    feature_version text NOT NULL,
    policy_version text NOT NULL,
    coverage_level text NOT NULL CHECK (coverage_level IN ('low','medium','high')),
    recovery_days_estimate integer CHECK (recovery_days_estimate >= 0),
    anomaly_level text CHECK (anomaly_level IN ('low','medium','high')),
    has_goal boolean NOT NULL,
    report_payload jsonb NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (transaction_id, model_version, policy_version),
    UNIQUE (id, user_id),
    FOREIGN KEY (transaction_id,user_id) REFERENCES silver.transaction_event(id,user_id)
);
CREATE INDEX report_user_time_idx ON silver.report(user_id, created_at DESC);
CREATE INDEX report_aggregate_idx ON silver.report(created_at, anomaly_level, recovery_days_estimate) WHERE status='ready';

CREATE TABLE silver.report_activity (
    id uuid PRIMARY KEY,
    user_id uuid NOT NULL,
    report_id uuid NOT NULL,
    kind text NOT NULL CHECK (kind IN ('opened','plan_adjusted')),
    occurred_at timestamptz NOT NULL,
    UNIQUE (report_id, kind, occurred_at),
    FOREIGN KEY (report_id,user_id) REFERENCES silver.report(id,user_id)
);
CREATE INDEX report_activity_time_idx ON silver.report_activity(occurred_at, kind);
CREATE TABLE silver.alert_decision (
    id uuid PRIMARY KEY,
    user_id uuid NOT NULL,
    report_id uuid NOT NULL,
    policy_version text NOT NULL,
    decision text NOT NULL CHECK (decision IN ('notify','store_only','suppress')),
    reason_codes text[] NOT NULL DEFAULT '{}',
    created_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (report_id,policy_version),
    FOREIGN KEY (report_id,user_id) REFERENCES silver.report(id,user_id)
);

CREATE TABLE gold.definition (
    id uuid PRIMARY KEY,
    owner_admin_id uuid,
    kind text NOT NULL CHECK (kind IN ('default','dynamic')),
    question text NOT NULL,
    semantic_plan jsonb NOT NULL,
    template_id text NOT NULL CHECK (template_id IN ('recovery_distribution_v1','anomaly_distribution_v1')),
    template_version text NOT NULL,
    prompt_version text NOT NULL,
    knowledge_version text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    CHECK ((kind='default' AND owner_admin_id IS NULL) OR (kind='dynamic' AND owner_admin_id IS NOT NULL))
);
CREATE TABLE gold.snapshot (
    definition_id uuid PRIMARY KEY REFERENCES gold.definition(id) ON DELETE CASCADE,
    source_revision bigint NOT NULL CHECK (source_revision >= 0),
    built_at timestamptz NOT NULL,
    expires_at timestamptz NOT NULL,
    status text NOT NULL CHECK (status IN ('ready','suppressed','invalid_aggregate')),
    payload jsonb NOT NULL CHECK (jsonb_typeof(payload)='object' AND
        payload->>'status' IN ('ready','suppressed','invalid_aggregate'))
);
CREATE TABLE gold.draft (
    id uuid PRIMARY KEY,
    owner_admin_id uuid NOT NULL,
    question text NOT NULL,
    proposed_plan jsonb NOT NULL,
    prompt_version text NOT NULL,
    knowledge_version text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    expires_at timestamptz NOT NULL,
    CHECK (expires_at > created_at)
);
CREATE INDEX draft_owner_expiry_idx ON gold.draft(owner_admin_id,expires_at);
CREATE TABLE gold.refresh_audit (
    id uuid PRIMARY KEY,
    definition_id uuid NOT NULL REFERENCES gold.definition(id) ON DELETE CASCADE,
    source_revision bigint NOT NULL,
    started_at timestamptz NOT NULL,
    finished_at timestamptz,
    status text NOT NULL CHECK (status IN ('running','ready','suppressed','failed')),
    error_code text
);
CREATE TABLE gold.source_revision (
    singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
    revision bigint NOT NULL DEFAULT 0
);
INSERT INTO gold.source_revision(singleton,revision) VALUES (true,0);

-- RLS is enabled and forced even for the table owner. Runtime roles never own tables.
ALTER TABLE bronze.ingest_event ENABLE ROW LEVEL SECURITY;
ALTER TABLE bronze.ingest_event FORCE ROW LEVEL SECURITY;
ALTER TABLE silver.transaction_event ENABLE ROW LEVEL SECURITY;
ALTER TABLE silver.transaction_event FORCE ROW LEVEL SECURITY;
ALTER TABLE silver.goal ENABLE ROW LEVEL SECURITY;
ALTER TABLE silver.goal FORCE ROW LEVEL SECURITY;
ALTER TABLE silver.consent ENABLE ROW LEVEL SECURITY;
ALTER TABLE silver.consent FORCE ROW LEVEL SECURITY;
ALTER TABLE silver.scenario ENABLE ROW LEVEL SECURITY;
ALTER TABLE silver.scenario FORCE ROW LEVEL SECURITY;
ALTER TABLE silver.report ENABLE ROW LEVEL SECURITY;
ALTER TABLE silver.report FORCE ROW LEVEL SECURITY;
ALTER TABLE silver.report_activity ENABLE ROW LEVEL SECURITY;
ALTER TABLE silver.report_activity FORCE ROW LEVEL SECURITY;
ALTER TABLE silver.alert_decision ENABLE ROW LEVEL SECURITY;
ALTER TABLE silver.alert_decision FORCE ROW LEVEL SECURITY;
ALTER TABLE gold.definition ENABLE ROW LEVEL SECURITY;
ALTER TABLE gold.definition FORCE ROW LEVEL SECURITY;
ALTER TABLE gold.snapshot ENABLE ROW LEVEL SECURITY;
ALTER TABLE gold.snapshot FORCE ROW LEVEL SECURITY;
ALTER TABLE gold.draft ENABLE ROW LEVEL SECURITY;
ALTER TABLE gold.draft FORCE ROW LEVEL SECURITY;
ALTER TABLE gold.refresh_audit ENABLE ROW LEVEL SECURITY;
ALTER TABLE gold.refresh_audit FORCE ROW LEVEL SECURITY;

CREATE POLICY bronze_insert ON bronze.ingest_event FOR INSERT TO fp_ingest
    WITH CHECK (user_id = nullif(current_setting('finpath.user_id', true),'')::uuid);
CREATE POLICY bronze_select_ingest ON bronze.ingest_event FOR SELECT TO fp_ingest
    USING (user_id = nullif(current_setting('finpath.user_id', true),'')::uuid);
CREATE POLICY transaction_ingest ON silver.transaction_event FOR INSERT TO fp_ingest
    WITH CHECK (user_id = nullif(current_setting('finpath.user_id', true),'')::uuid);
CREATE POLICY transaction_user_read ON silver.transaction_event FOR SELECT TO fp_user_api, fp_analysis
    USING (user_id = nullif(current_setting('finpath.user_id', true),'')::uuid);
CREATE POLICY goal_user_read ON silver.goal FOR SELECT TO fp_user_api, fp_analysis
    USING (user_id = nullif(current_setting('finpath.user_id', true),'')::uuid);
CREATE POLICY goal_user_insert ON silver.goal FOR INSERT TO fp_user_api
    WITH CHECK (user_id = nullif(current_setting('finpath.user_id', true),'')::uuid);
CREATE POLICY goal_user_update ON silver.goal FOR UPDATE TO fp_user_api
    USING (user_id = nullif(current_setting('finpath.user_id', true),'')::uuid)
    WITH CHECK (user_id = nullif(current_setting('finpath.user_id', true),'')::uuid);
CREATE POLICY consent_user_read ON silver.consent FOR SELECT TO fp_user_api
    USING (user_id = nullif(current_setting('finpath.user_id', true),'')::uuid);
CREATE POLICY consent_user_insert ON silver.consent FOR INSERT TO fp_user_api
    WITH CHECK (user_id = nullif(current_setting('finpath.user_id', true),'')::uuid);
CREATE POLICY consent_user_update ON silver.consent FOR UPDATE TO fp_user_api
    USING (user_id = nullif(current_setting('finpath.user_id', true),'')::uuid)
    WITH CHECK (user_id = nullif(current_setting('finpath.user_id', true),'')::uuid);
CREATE POLICY scenario_user_read ON silver.scenario FOR SELECT TO fp_user_api
    USING (user_id = nullif(current_setting('finpath.user_id', true),'')::uuid);
CREATE POLICY scenario_user_insert ON silver.scenario FOR INSERT TO fp_user_api
    WITH CHECK (user_id = nullif(current_setting('finpath.user_id', true),'')::uuid);
CREATE POLICY scenario_user_delete ON silver.scenario FOR DELETE TO fp_user_api
    USING (user_id = nullif(current_setting('finpath.user_id', true),'')::uuid);
CREATE POLICY report_user_read ON silver.report FOR SELECT TO fp_user_api, fp_analysis
    USING (user_id = nullif(current_setting('finpath.user_id', true),'')::uuid);
CREATE POLICY report_analysis_insert ON silver.report FOR INSERT TO fp_analysis
    WITH CHECK (user_id = nullif(current_setting('finpath.user_id', true),'')::uuid);
CREATE POLICY activity_user_read ON silver.report_activity FOR SELECT TO fp_user_api, fp_analysis
    USING (user_id = nullif(current_setting('finpath.user_id', true),'')::uuid);
CREATE POLICY activity_user_insert ON silver.report_activity FOR INSERT TO fp_user_api
    WITH CHECK (user_id = nullif(current_setting('finpath.user_id', true),'')::uuid);
CREATE POLICY alert_user_read ON silver.alert_decision FOR SELECT TO fp_user_api, fp_analysis
    USING (user_id = nullif(current_setting('finpath.user_id', true),'')::uuid);
CREATE POLICY alert_analysis_insert ON silver.alert_decision FOR INSERT TO fp_analysis
    WITH CHECK (user_id = nullif(current_setting('finpath.user_id', true),'')::uuid);
CREATE POLICY report_gold_read ON silver.report FOR SELECT TO fp_gold_builder USING (true);
CREATE POLICY activity_gold_read ON silver.report_activity FOR SELECT TO fp_gold_builder USING (true);

CREATE POLICY definition_builder ON gold.definition FOR ALL TO fp_gold_builder USING (true) WITH CHECK (true);
CREATE POLICY snapshot_builder ON gold.snapshot FOR ALL TO fp_gold_builder USING (true) WITH CHECK (true);
CREATE POLICY draft_builder ON gold.draft FOR ALL TO fp_gold_builder USING (true) WITH CHECK (true);
CREATE POLICY refresh_builder ON gold.refresh_audit FOR ALL TO fp_gold_builder USING (true) WITH CHECK (true);
CREATE POLICY definition_admin ON gold.definition FOR SELECT TO fp_admin_reader
    USING (owner_admin_id IS NULL OR owner_admin_id = nullif(current_setting('finpath.admin_id', true),'')::uuid);
CREATE POLICY snapshot_admin ON gold.snapshot FOR SELECT TO fp_admin_reader
    USING (EXISTS (SELECT 1 FROM gold.definition d WHERE d.id = definition_id));
CREATE POLICY draft_admin ON gold.draft FOR SELECT TO fp_admin_reader
    USING (owner_admin_id = nullif(current_setting('finpath.admin_id', true),'')::uuid);

REVOKE ALL ON ALL TABLES IN SCHEMA bronze, silver, gold FROM PUBLIC;
GRANT SELECT, INSERT ON bronze.ingest_event TO fp_ingest;
GRANT INSERT ON silver.transaction_event TO fp_ingest;
GRANT SELECT ON silver.transaction_event, silver.goal, silver.consent, silver.scenario,
    silver.report, silver.report_activity, silver.alert_decision TO fp_user_api;
GRANT INSERT, UPDATE ON silver.goal TO fp_user_api;
GRANT INSERT, UPDATE ON silver.consent TO fp_user_api;
GRANT INSERT, DELETE ON silver.scenario TO fp_user_api;
GRANT INSERT ON silver.report_activity TO fp_user_api;
GRANT SELECT ON silver.transaction_event, silver.goal, silver.report TO fp_analysis;
GRANT INSERT ON silver.report TO fp_analysis;
GRANT SELECT, INSERT ON silver.alert_decision TO fp_analysis;
GRANT SELECT ON silver.report, silver.report_activity TO fp_gold_builder;
GRANT SELECT, INSERT, UPDATE, DELETE ON gold.definition, gold.snapshot TO fp_gold_builder;
GRANT SELECT, INSERT, UPDATE, DELETE ON gold.draft, gold.refresh_audit TO fp_gold_builder;
GRANT SELECT, UPDATE ON gold.source_revision TO fp_gold_builder;
GRANT SELECT ON gold.definition, gold.snapshot, gold.draft TO fp_admin_reader;
COMMIT;
