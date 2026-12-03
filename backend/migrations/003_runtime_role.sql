-- Run after creating LOGIN role finpath_runtime with a strong password in Supabase SQL Editor.
-- Only the server receives that password. Never add finpath to Supabase exposed schemas.
BEGIN;
GRANT USAGE ON SCHEMA finpath TO finpath_runtime;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA finpath TO finpath_runtime;

CREATE POLICY runtime_access ON finpath.bronze_events TO finpath_runtime USING (true) WITH CHECK (true);
CREATE POLICY runtime_access ON finpath.transactions TO finpath_runtime USING (true) WITH CHECK (true);
CREATE POLICY runtime_access ON finpath.goals TO finpath_runtime USING (true) WITH CHECK (true);
CREATE POLICY runtime_access ON finpath.silver_reports TO finpath_runtime USING (true) WITH CHECK (true);
CREATE POLICY runtime_access ON finpath.gold_definitions TO finpath_runtime USING (true) WITH CHECK (true);
CREATE POLICY runtime_access ON finpath.gold_snapshots TO finpath_runtime USING (true) WITH CHECK (true);
CREATE POLICY runtime_access ON finpath.medallion_state TO finpath_runtime USING (true) WITH CHECK (true);
CREATE POLICY runtime_access ON finpath.dashboard_drafts TO finpath_runtime USING (true) WITH CHECK (true);
CREATE POLICY runtime_access ON finpath.seed_state TO finpath_runtime USING (true) WITH CHECK (true);
COMMIT;
