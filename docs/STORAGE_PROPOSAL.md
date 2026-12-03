# Medallion storage architecture

Use PostgreSQL as the deployment database with separate Bronze, Silver and Gold schemas/roles. SQLite implements the same logical layers for local smoke tests. Do not use Hugging Face CSV as the application's live database.

```text
event / CoFinFAD import
  -> Bronze minimal ingestion envelope and provenance
  -> Silver scoped normalized transaction and validated model report
  -> Gold predefined and approved dynamic definitions
  -> versioned snapshots -> saved dashboard
```

Bronze in the demo stores source, event key, receipt time and parsed payload. Raw OS notification text is transient and never persisted. Silver holds user scoped transactions, goals and report projections. Gold contains cohort results only. Silver revision invalidates Gold; a worker calls `refresh_registered_gold` after updates or on a schedule, while reads refresh stale snapshots as fallback. One registry definition is stored per dashboard, not a physical table per prompt.

| Storage area | Main records | Access |
| --- | --- | --- |
| Bronze PostgreSQL schema | ingestion envelope, source key, provenance and import manifest | ingest worker only |
| Silver PostgreSQL schema | consent, normalized transaction, goal, validated report and model lineage | user-scoped API and workers |
| Gold PostgreSQL schema | predefined aggregates, saved dynamic plans/template IDs, snapshots and freshness revision | admin aggregate role; no user-level rows |
| Object storage | versioned ML artifacts and optional source import manifest/checksum | ML job role, never dashboard prompt |
| Queue/outbox | transaction accepted → analysis → report → aggregate refresh | at-least-once workers with idempotent consumers |

Initial release can use one PostgreSQL instance with distinct schemas and roles. Partition high-volume transactions by month only when measured query/retention cost warrants it. Index `(user_id, occurred_at)` and unique `(user_id, source_event_key)`. Record dataset name, revision, checksum, import run ID and original currency/units on demo imports. Backups need restore tests; deletion must propagate from user records to reports and aggregates. Encrypt connections and storage, keep secrets outside Git, and define retention before real notifications are ingested.

Dynamic Gold: prompt → agent proposes question/metric/cohort/period/blocks using a versioned knowledge base → human confirms → semantic validator → approved template ID → parameterized Silver-only query → cohort checks on total and each cell → Gold snapshot → saved dashboard ID. The model cannot emit executable SQL, DDL or new columns. A new metric needs an approved catalog/template migration. The local registry implements recovery-day and anomaly-level distributions; report-open and plan-adjustment rates await Silver event tables. `recovery_days` is the midpoint of the model recovery-week range multiplied by seven, an estimate rather than actual observed recovery.

Dashboard templates use a 12-column grid with one question and high-severity report share in the hero. Impact dashboards pair a severity distribution with a two-band comparison of mean pressure score by transaction amount. Anomaly dashboards pair severity distribution with the monthly high-anomaly rate; comparison questions use ranked segment bars. At tablet widths the charts stack; at phone widths the hero and legends stack. Distribution percentages use report counts, so slices sum to 100% even when one person has reports in several severity groups. Monthly cells are omitted below the 50-person minimum for both the month and its high subset; missing months must not be interpreted as zero activity.

On startup and registered-Gold refresh, known legacy auto-generated impact and anomaly layouts migrate in place to the current metric-specific asset set. Definition IDs and owners remain stable; their old snapshots are invalidated and rebuilt. Custom/new layouts outside those known signatures are left intact.

The current demo cohort is synthetic v6: 1,030 distinct report owners with uneven severity, goal and large-spend cells, plus deterministic variation in scores, amounts and recovery estimates, with repeat reports for some users and anomaly levels that differ from impact-score bands. Complete months differ in volume; the leading and current partial months are omitted from monthly charts. Older synthetic cohorts remain in the local database for compatibility but are excluded from demo Gold. Live Gold excludes all `demo-cohort-*` rows. A dashboard prompt with no unique supported intent returns a server-owned clarification question and allowed metric choices. Selecting one submits the original prompt plus an enum choice, then the normal plan confirmation and approved SQL-template path runs. The raw prompt and private identifiers remain outside LLM calls. The system does not measure delivered-alert frequency because Silver has no alert-delivery event projection.

The group comparison asset answers “Which user group has the highest rate of high-pressure spending reports?” It compares four goal-status × transaction-amount segments (amount threshold: 3 million VND) over the requested period. Each rate uses high-pressure report count (impact score ≥ 0.66) divided by all eligible report count in that segment. A person may contribute reports to more than one segment over time. Gold suppresses the entire comparison unless all four segments and their high-pressure subsets contain at least 50 distinct users. The prompt planner may select this registered metric, but cannot send SQL to the database. The backend compiles a fixed Silver-only aggregate with bound time and dataset scope, then validates cohort privacy and the dashboard spec before caching it. New comparison axes need an explicit catalog, data and query-template addition.

COFINFAD is a research/demo source. Its transaction file has `customer_id,date,amount,type`. `Deposit` is inflow; `Payment` and `Withdrawal` are outflow; `Transfer` has unknown direction and is excluded from the BE demo import. The CSV amount is in the dataset's native unit, not VND; the demo must not format it with `₫`. The public dataset viewer currently fails to cast the separate customer and transaction CSVs into one split, so import the transaction file directly. The local bounded importer is `python -m finpath.cofinfad --customer-id ... --limit 100`; it never writes into `ml/`.
