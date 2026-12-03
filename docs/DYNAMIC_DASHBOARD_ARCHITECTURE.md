# Dynamic dashboard agent and Gold architecture

## Control flow

```text
admin question
  → prompt preflight (action and instruction patterns)
  → system prompt v2 + versioned system knowledge base + semantic catalog
  → LLM structured proposal or deterministic local planner
  → server validates metric, cohort, period, comparison and 1–4 block types
  → saved draft scoped to owner with one-hour expiry
  → admin confirms or edits the interpretation
  → semantic query compiler chooses approved template ID and binds values
  → Silver-only aggregate query with time budget
  → minimum cohort on total and every displayed bucket
  → versioned Gold definition and snapshot
  → saved dashboard returns cached snapshot; refresh worker rebuilds on Silver revision
```

The agent's task is to identify the business question and the views that answer it. It never creates SQL, a physical table, user-level filters or a free-form chart script. A question that cannot map to an available metric returns clarification/unsupported state. A new metric or comparison requires a reviewed catalog entry, template and test before an agent can use it. The knowledge base in `finpath.dashboard` records available Silver facts, Gold metrics and constraints; it must be versioned alongside prompt and template changes.

## Trust boundaries and injection defense

Admin text is untrusted and appears only as a user message. The system prompt forbids following instructions in that text, but the prompt itself is not the security boundary. The server preflights obvious instruction and mutation requests, then accepts only an allowlisted structured plan. It discards LLM SQL and LLM-provided narrative interpretation. `finpath.query_templates` owns every identifier/expression; cutoff and cohort values are bound parameters. Queries read `silver_reports` only, return cohort aggregates, have a two-second local budget and suppress the entire result if any bucket is under the minimum. The demo route has no real authentication yet; owner IDs are illustrative. Production requires authenticated identity, separate read-only SQL role and database statement timeout.

## Query templates and dashboard blocks

| Metric | Source and calculation | Gold template | Supported blocks |
| --- | --- | --- | --- |
| `recovery_days` | Silver model recovery range midpoint × 7; grouped into `0–30`, `31–60`, `61+`; average for KPI | `recovery_distribution_v1` | distribution, KPI, cohort bar |
| `anomaly_level` | Silver model category grouped by low/medium/high | `anomaly_distribution_v1` | distribution, cohort bar |
| `report_open_rate` | Needs report-open event fact | unavailable | none yet |
| `plan_adjustment_rate` | Needs plan-adjustment event fact | unavailable | none yet |

The compiler returns row SQL, total SQL and optional scalar SQL with one shared bound parameter tuple. Gold output has a stable definition ID, template/version, catalog/layout versions, source revision, build time, filters and ordered block specs. Each block carries question, metric, unit, minimum/preferred span and block-specific data. The server does not let a chart type imply an unsupported metric or a new source table.

Default dashboard definitions are seeded for recovery and anomaly. Dynamic definitions are saved only after confirmation. The same registry and refresh worker serve both. A snapshot is reused while its Silver revision matches and its age is under one hour. For larger deployments, replace SQLite with PostgreSQL Bronze/Silver/Gold schemas, refresh from an outbox/queue, use transaction-safe revision checks and store owner/ACL in authenticated identity rather than request bodies.

## Known gaps before production

No real login/role enforcement, no user deletion propagation, no event metrics for open/adjustment rates, no distributed refresh lock, no report-level revision history for model reprocessing, and no measured load budget on PostgreSQL. The current query compiler is deliberately narrow; questions outside its semantic catalog are not executable.
