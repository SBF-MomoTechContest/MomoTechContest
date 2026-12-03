# FinPath backend plan

Based on `docs/architecture/DEV_HANDOFF.md` in the parent workspace and TinyBigCorp's Clean Architecture guides. This repository owns its code; TinyBigCorp is a reference, not a runtime dependency.

## Layers and delivery

`api` validates HTTP contracts and authorization; `application` orchestrates use cases; `domain` calculates reports and validates dashboard plans; `infrastructure` owns durable storage, cohort aggregates and the optional LLM adapter. Dependencies point inward. Start as one deployable API with explicit module boundaries. Extract services only when operational load warrants it.

1. Ingest a normalized demo transaction with idempotency key and user scope. Keep raw notifications out of durable storage. Add connector parsing behind an adapter later.
2. Send a versioned `ModelRequest` containing the candidate, prior 90-day transaction history, optional goal and actual/hypothetical marker to the ML agent's `ModelClient`. The backend validates `ModelResponse`, binds it to the request and adds lineage. The ML agent owns baseline, anomaly, forecast and calibration. Until an adapter is connected, report endpoints return 503.
3. Evaluate hypothetical transactions through the same model boundary without persisting them as actual transactions. Persist only an explicitly saved scenario in a separate store. Goal capacity is available with a target; completion date requires user supplied opening progress.
4. Aggregate reports by cohort in a restricted job. Never expose raw events to admin queries. Define metric semantics, minimum cohort count, permitted dimensions and templates centrally.
5. Agent planning pipeline: admin prompt → system prompt + catalog → structured intent (question, metric, cohort, time, comparison) → visible editable confirmation → validated dashboard plan → approved query template + bound parameters → per-cell cohort guard → answer blocks → versioned dashboard spec. Agent cannot emit SQL or numeric claims. Missing metric, ambiguity, unsupported action, excessive scope and small cohort are typed states.
6. Add authenticated persistence, retention policy, connector tests, forecast calibration and browser integration before real user data. Current code is a runnable contract/prototype skeleton, not a production finance model.

## Dashboard composition contract

Use a 12-column desktop grid, 8-column tablet grid, 4-column mobile grid, 16/12/8 px gaps. A block declares type, metric, question answered, minimum span and preferred span; the server validates it, the client chooses placement. KPI: min 3, preferred 3 columns; distribution/time series: min 6, preferred 8; cohort comparison/table: min 6, preferred 12. Reading order follows question → headline → distribution/trend → breakdown. At most 4 initial blocks. Never shrink a chart under its minimum; wrap to next row. At narrow widths all blocks span the full available grid. Height follows content; charts use a 280 px desktop and 220 px mobile minimum, tables scroll horizontally. Reflow must preserve DOM reading order and the primary answer first. Use common filter scope, units, denominator, coverage, data freshness and suppression markers on every block. Do not render a block if any displayed cohort cell falls below the threshold; do not infer hidden values from totals.

## FE contract gaps to reconcile

The current user wireframe contains `Tiền dự kiến còn lại`, absolute ranges, goal completion dates and day delays without confirmed opening balance/progress. Those cards need conditional fields and an insufficient-data state. Admin wireframe hardcodes a 50-person threshold and SQL preview; make threshold configuration-driven, show query template/parameters only after guard, and never let the browser submit SQL. FE also explores multiple hypothetical entries; the first BE contract supports one entry and must be extended deliberately for scenario bundles.

## User report frame and copy boundary

The FE report (F4) and scenario result (F5b) use a fixed five-part frame: unusual amount, near-term impact, recovery, optional goal impact, and one action. The backend returns ordered section IDs, heading, structured facts, and brief narrative. The FE must render only sections present and put `coverage` below the frame. Do not show absolute remaining money or goal completion dates unless dedicated validated fields and required opening inputs are added. A missing model value omits that claim rather than replacing it with a guess.

Personalization is limited to tone and approved microcopy variants. The LLM sees controlled enum tags only and returns a variant index. BE owns the variants and rejects all other output. User-controlled notification/source/goal text never enters the copy prompt. The report does not pass raw ML reason strings to the copy agent. This limits both prompt injection and extra claims; future free-form copy requires a separate claim-verification design.
