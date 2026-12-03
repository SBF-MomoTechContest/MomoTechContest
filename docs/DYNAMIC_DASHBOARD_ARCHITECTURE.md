# Dynamic dashboard agent and Gold architecture

## Control flow

```text
admin question
  → prompt preflight (action and instruction patterns)
  → local privacy gate: reject identifiers and extract controlled business signals
  → prompt analysis model: controlled signals to intent, cohort hint and period
  → server validates intent schema
  → SQL planning model: validated intent to metric, cohort, period, comparison from catalog/knowledge base
  → server validates semantic query; model never emits executable SQL
  → dashboard design model: sees validated semantic fields only; selects 1–4 allowed block types
  → server validates ordered blocks and layout constraints
  → saved draft scoped to owner with one-hour expiry
  → admin confirms or edits the interpretation
  → semantic query compiler chooses approved template ID and binds values
  → Silver-only aggregate query with time budget
  → minimum cohort on total and every displayed bucket
  → versioned Gold definition and snapshot
  → saved dashboard returns cached snapshot; refresh worker rebuilds on Silver revision
```

Separately, the user report model receives only controlled section/tone enums and chooses one of the backend-approved phrases. It never receives raw notification text, financial facts or identifiers. The four roles use independent `FINPATH_PROMPT_*`, `FINPATH_SQL_*`, `FINPATH_DESIGN_*` and `FINPATH_REPORT_*` model settings. Each role has a deterministic fallback when its pair is unset.

The backend receives the original admin text, but the free/external prompt model receives only locally extracted enum signals. If local parsing cannot identify a supported intent, it asks for clarification without calling the provider. The SQL planning model maps those fields to approved semantic fields; the dashboard design model chooses a view from the validated query. No external model sees raw prompt text, notification data, financial values or SQL. No model can create executable SQL, a physical table, user-level filters or a free-form chart script. A question that cannot map to an available metric returns clarification/unsupported state. A new metric or comparison requires a reviewed catalog entry, template and test before use. The knowledge base in `finpath.dashboard` records available Silver facts, Gold metrics and constraints; it must be versioned alongside prompt and template changes.

## Trust boundaries and injection defense

Admin text is untrusted. The server rejects obvious instruction, mutation, individual-targeting and identifier requests before parsing. Regex detection is a helpful rejection rule, not the privacy guarantee: the external payload is built exclusively from server-owned enum values and a bounded period. The original question is never stored in a draft or Gold definition; the server derives a title from catalog fields again at confirmation. The server accepts only an allowlisted structured plan and discards LLM SQL or free-form narrative. `finpath.query_templates` owns every identifier/expression; cutoff and cohort values are bound parameters. Queries read `silver_reports` only, return cohort aggregates, have a two-second local budget and suppress the entire result if any bucket is under the minimum. Do not log request bodies or provider payloads in deployment. The demo route has no real authentication yet; owner IDs are illustrative. Production requires authenticated identity, separate read-only SQL role and database statement timeout.

## Query templates and dashboard blocks

| Metric | Source and calculation | Gold template | Supported blocks |
| --- | --- | --- | --- |
| `impact_score` | Silver model v2 impact score (0–1), grouped low/medium/high; average displayed as points out of 100 | `impact_distribution_v2` | distribution, KPI, amount comparison, monthly count fallback |
| `recovery_days` | Legacy v1 only: recovery range midpoint × 7; no new v2 facts | `recovery_distribution_v1` | distribution, KPI, cohort bar |
| `anomaly_level` | Silver model category grouped by low/medium/high | `anomaly_distribution_v1` | distribution, monthly high-rate line |
| `high_impact_rate_by_group` | Reports with impact score ≥ 0.66 divided by all reports in each goal × amount segment | `high_impact_goal_amount_v1` | ranked cohort bars |
| `high_anomaly_rate_by_group` | Reports with anomaly level high divided by all reports in each goal × amount segment | `high_anomaly_goal_amount_v1` | ranked cohort bars |
| `report_open_rate` | Needs report-open event fact | unavailable | none yet |
| `plan_adjustment_rate` | Needs plan-adjustment event fact | unavailable | none yet |

The compiler returns row SQL, total SQL and optional scalar SQL with one shared bound parameter tuple. Gold output has a stable definition ID, template/version, catalog/layout versions, source revision, build time, filters and ordered block specs. Each block carries question, metric, unit, minimum/preferred span and block-specific data. The server does not let a chart type imply an unsupported metric or a new source table.

Default dashboard definitions are seeded for impact and anomaly. Dynamic definitions are saved only after confirmation. The same registry and refresh worker serve both. A snapshot is reused while its Silver revision matches and its age is under one hour. For larger deployments, replace SQLite with PostgreSQL Bronze/Silver/Gold schemas, refresh from an outbox/queue, use transaction-safe revision checks and store owner/ACL in authenticated identity rather than request bodies.

## Known gaps before production

Contest account login and role enforcement run in the single-process SQLite app; user deletion increments Silver revision. Remaining gaps are multi-user identity, event metrics for open/adjustment rates, distributed refresh lock, report-level revision history for model reprocessing, and a measured load budget on PostgreSQL. The current query compiler is deliberately narrow; questions outside its semantic catalog are not executable.
