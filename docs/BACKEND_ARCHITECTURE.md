# FinPath backend architecture, module contracts and deployment stages

Status: the transaction/goal store, application use cases, ML boundary, report frame and a local Bronze–Silver–Gold dashboard registry have code. Authentication, connectors, calibrated ML adapter, full event metrics and production operations are still gates before real user traffic. The `ml/` tree is owned by the separate model agent.

Storage choice and boundaries: see `STORAGE_PROPOSAL.md`. CoFinFAD is loaded only through a bounded demo importer that skips unknown-direction transfers; it is not a complete cashflow ledger.

## Runtime path

```text
notification connector or demo event
  -> ingestion boundary (validate, parse confidence, source identity)
  -> transaction use case (idempotency, user scope)
  -> transaction store (actual events only)
  -> analysis use case -> versioned ModelRequest -> ModelClient -> ModelResponse validation
  -> deterministic report frame -> bounded copy selection -> report/alert policy
  -> report store + cohort aggregation job -> semantic catalog -> dashboard plan
  -> query guard -> aggregate repository -> suppression -> dashboard spec
```

A hypothetical event enters analysis directly, with `kind=hypothetical`; it never calls transaction ingest. Raw notification content must be discarded after extraction and must never enter ML, copy LLM or admin aggregation. Each boundary should have a request ID and structured error. The backend owns orchestration, policy, storage and authorization; the ML agent owns statistical modeling and calibration.

## Module ownership

| Module | Input → output | Current state | Next gate |
| --- | --- | --- | --- |
| `finpath.api` | validated HTTP → use case result | demo routes | auth, role, rate limit, consent |
| `finpath.application` | command → store/model/report | actual/hypothetical flows | retries, report persistence, alert decision |
| `finpath.store` | Bronze envelope and scoped Silver transaction/goal → durable record | SQLite adapter, atomic idempotency | versioned migrations, PostgreSQL adapter, retention |
| connector/normalizer | OS notification → normalized event | contract only | source-specific parsers, dedup fingerprint, confidence review |
| `finpath.ml` | versioned candidate/history/goal → validated model result | protocol + schemas | agent adapter, timeout, model registry |
| `finpath.report_view` | validated result → ordered facts and approved copy | implemented | localization, copy review, report version store |
| alert policy | report + user preference → notify/store | planned | quiet hours, confidence threshold, feedback |
| `finpath.medallion` | validated report → Silver projection → approved Gold template/snapshot | SQLite demo with refresh entry point | PostgreSQL schemas, queue, deletion propagation |
| `finpath.dashboard` | prompt → confirmed semantic plan → spec | plan, catalog and suppression | richer approved metric catalog and query budgets |
| operations | health, audit, telemetry, secrets | planned | deployment config, monitoring, backup/restore |

The HTTP layer must not calculate financial estimates or assemble SQL. A model result must match the request ID, history count and observation window. The report layer determines which facts can appear; LLM only chooses a vetted phrase. Admin planning cannot query raw transaction rows. Every aggregate cell needs its own cohort threshold.

## Storage and privacy boundary

Current SQLite schema stores `transactions` and `goals`; `UNIQUE(user_id,idempotency_key)` makes retry safe. Queries always include `user_id`. It does not store original notification text or hypothetical transactions. The local database path is `FINPATH_DB_PATH` (default `backend/data/finpath.db` relative to the backend package), which is excluded from source control. For multiple workers or a deployed database, replace this adapter with PostgreSQL and migrations; SQLite init-on-start is only the first deployment slice. Keep report lineage with model/feature/policy versions and make deletion remove associated reports and aggregates.

## Delivery sequence and acceptance gates

1. **Ingestion:** connector fixture formats, consent, validated time zone, persistent idempotency, conflict response, user-scoped reads. No credentials or OTP.
2. **Analysis:** model agent supplies `ModelClient`, typed result validation, timeout/error mapping, observed-data coverage, historical replay and model version. A missing model is a 503, not a made-up report.
3. **Report:** fixed five-question frame, optional goal, one action, alert policy, immutable lineage, report persistence. No absolute balance without opening balance.
4. **Admin projection:** cohort-only materialization from report events, metric definitions, minimum cohort and per-cell suppression, no prompt path to raw events.
5. **Dynamic dashboard:** structured plan, human confirmation, approved template IDs with bound values, read-only database role, limits and timeouts, versioned spec and audit trail.
6. **Operations:** identity and role isolation, secrets, migrations, retention and erasure, health/metrics, backup restore and load tests. Only after these gates should demo routes be replaced for real users.

## Cross-agent handoff

The ML agent implements `ModelClient.analyze(ModelRequest) -> ModelResponse`, with all timestamps timezone-aware. `history` contains only transactions strictly before `candidate`; `kind` distinguishes actual and hypothetical. Model outputs cannot include goal completion without supplied opening progress. Model changes require a new `model_version` and contract tests; backward-incompatible schema changes require a new `schema_version`. The backend will not import notebooks or training code into the API process.
