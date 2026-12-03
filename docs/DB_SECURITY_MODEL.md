# PostgreSQL Medallion data model and access control

## Data and roles

The deployable schema is in `backend/migrations/001_medallion.sql`. It targets PostgreSQL 16+ and a **fresh database**. The SQLite demo is a separate adapter and is not a migration source. No existing data is dropped by the SQL migration.

| Layer | Tables | Runtime role |
| --- | --- | --- |
| Bronze | `ingest_event` (minimal parsed payload, source key, hash, parser version) | `fp_ingest` inserts and reads only its user context |
| Silver | `transaction_event`, `goal`, `consent`, `scenario`, `report`, `report_activity`, `alert_decision` | `fp_user_api` accesses its user context; `fp_analysis` reads scoped inputs and writes scoped reports/alerts |
| Gold | `definition`, `draft`, `snapshot`, `source_revision`, `refresh_audit` | `fp_gold_builder` aggregates Silver reports/activities and maintains Gold; `fp_admin_reader` sees only allowed Gold definitions/snapshots/drafts |

All runtime roles are `NOLOGIN`, `NOSUPERUSER`, `NOBYPASSRLS`. Provision a different login/secret for each service role and grant exactly one of these roles to that login. Do not use the migration owner at runtime. The Gold builder has access to Silver report facts because it must aggregate them; it never receives Bronze or transaction-table privileges. The admin reader has no Bronze/Silver schema access or Gold write privilege. The Silver transaction, report, activity and alert foreign keys include `(id,user_id)` to reject cross-user references.

Every user-scoped table has RLS enabled and forced. Policies compare `user_id` to transaction-local `finpath.user_id`; admin Gold policies compare `owner_admin_id` to transaction-local `finpath.admin_id`, while default definitions have no owner. An absent setting denies access. Only the authenticated API boundary may set these values via `finpath.postgres_context` using `set_config(..., true)` inside a transaction. Custom PostgreSQL settings can be changed by a role able to issue arbitrary SQL: therefore runtime credentials must never be exposed to clients, and no user-controlled SQL may execute on these connections. Pool connections by service role, not by caller; the identity setting is local to each transaction. These settings are **not** a substitute for application authentication.

## Deployment and verification

1. On a disposable PostgreSQL 16+ database, run `psql -v ON_ERROR_STOP=1 -f backend/migrations/001_medallion.sql` using a migration principal allowed to create roles and schemas. This migration is intended for a fresh DB and does not use `IF NOT EXISTS` for roles/tables.
2. Run `psql -v ON_ERROR_STOP=1 -f backend/migrations/security_smoke.sql` as a test superuser. It switches to runtime roles, asserts RLS isolation and forbidden privileges, and rolls back its fixture rows.
3. Separately verify login provisioning, TLS, backup/restore and deployment secrets in the target environment. Run application migrations before allowing traffic. Disable demo routes before production.

`pglast` parses both SQL files in the test suite. Parser success confirms syntax, not PostgreSQL execution or effective grants. At the time of this change, no PostgreSQL server was available locally, so step 2 remains unexecuted. The DB model still needs a production Postgres repository adapter, consent enforcement at ingest, erase/retention jobs, migration/version management and a deployed authentication provider.

Bronze intentionally rejects extra parsed-payload keys to make raw notification text harder to persist. It does not accept OTP, credential or full message fields. Gold templates are allowlisted at both application and DB definition layers; Gold snapshots are produced from aggregate queries and still require code review to ensure no user-level fields are added later. Monetary values use `amount_minor` plus `currency_code`; CoFinFAD has unspecified native units and must not be mislabeled VND.
