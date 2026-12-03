# FinPath backend skeleton

Install: `py -m pip install -e ".[test]"` from `backend/`. Run: `py -m uvicorn finpath.api:app --reload`. Open `/docs` for the demo API.

For local LLM testing, fill the repository root `.env` with the four independent model pairs in `.env.example`: `FINPATH_PROMPT_*` reads the original admin prompt into controlled intent, `FINPATH_SQL_*` maps validated intent to an approved semantic query, `FINPATH_DESIGN_*` composes dashboard blocks, and `FINPATH_REPORT_*` selects report wording. The same provider key can be used for all four with different model IDs. The API loads nonempty values at startup; process environment variables take precedence. Restart the API after editing `.env`. Leave pairs blank to use deterministic local fallbacks. Legacy `FINPATH_LLM_*` and `FINPATH_COPY_*` still work when the new SQL/report pairs are empty. `.env` and `.env.*` are ignored by Git except `.env.example`. Never put API keys in `VITE_` variables.

This is an intentionally limited first slice: SQLite-backed, unauthenticated demo routes under `/v1/demo`, a strict ML input/output contract, and a Medallion Gold registry. Set `FINPATH_DB_PATH` to a writable SQLite path; the default is `backend/data/finpath.db` relative to this file. `finpath/ml_adapter.py` implements the local artifact adapter. It remains disabled unless `FINPATH_ML_ENABLED=1`; when enabled, model files are preloaded during API import and missing/checksum-invalid artifacts fail startup. Without the adapter, report endpoints return HTTP 503. Confirmed dashboards save their approved template and Gold snapshot; unsupported metrics return 422. Do not expose demo routes or use real financial data in deployment. See `docs/BACKEND_ARCHITECTURE.md`, `docs/STORAGE_PROPOSAL.md` and `docs/ML_BE_DEPLOY_PLAN.md` for deployment gates.

For a combined development environment, install both packages with Python 3.12:

```powershell
py -3.12 -m venv .venv
.venv\Scripts\python.exe -m pip install -e "ml[dev]" -e "backend[test]"
```

Export the trained bundle before starting the ML-enabled API. `GET /health/live` checks the
process; `GET /health/ready` succeeds only when the adapter has loaded.

The backend parses the original admin text locally. External/free models receive only controlled intent/cohort/period signals, approved semantic fields, or section/tone enums; they never receive raw prompts, user IDs, transactions, goal names or report numbers. The original question is not persisted in a dashboard definition. The SQL planning model selects only an allowlisted metric/cohort/period, and server-owned templates compile parameterized SQL after admin confirmation. The design model selects 1-4 approved blocks and cannot add data or code. Each model has a deterministic local fallback. Invalid output is rejected before saving a draft. Unknown phrasing requires clarification rather than sending raw text to a provider.

User report response uses `frame_version`, `kind`, `label`, ordered `sections`, `coverage`, and `lineage`. Each section has a stable `id`, `heading`, machine `facts`, and short `narrative`. FE renders numbers from `facts` and hides absent sections; no free-form LLM text is rendered. Set `FINPATH_REPORT_API_KEY` and `FINPATH_REPORT_MODEL` to let the report model choose from approved variants by section and tone. The copy prompt contains only controlled enum tags. The API never sends raw notification, merchant or goal name to this agent. If the agent fails or returns anything other than variant 0/1, approved default copy is used.

API mapping: history uses `GET /v1/demo/users/{user_id}/transactions`; goals use `PUT/GET /v1/demo/users/{user_id}/goal`; actual reports use `GET /v1/demo/users/{user_id}/transactions/{transaction_id}/report`; scenarios use `POST /v1/demo/users/{user_id}/scenarios/evaluate`. Report and scenario accept optional `tone=neutral|warm|concise`. Dashboard planning uses `POST /v1/demo/admin/dashboard/drafts` then `POST /v1/demo/admin/dashboard/confirm`; saved dashboards use `GET /v1/demo/admin/dashboard/{definition_id}`, defaults use `GET /v1/demo/admin/dashboards/default`. Routes remain demo only: there is no identity/authorization or complete immutable report store yet. Multi-event scenarios and absolute balance claims are not supported.

For a bounded CoFinFAD smoke import, run `py -m finpath.cofinfad --customer-id 93716481 --limit 50 --db data/cofinfad_smoke.db` from `backend/`. The importer reads the local `ml/data/raw/transactions_data.csv`, never downloads data or modifies `ml/`, and skips `Transfer` because its direction is unknown. The dataset amount has no VND conversion. Keep this database local and ignored by Git. Run `py -m pytest tests -q -p no:cacheprovider` for repeatable contract and storage tests.

Gold refresh worker entry point: `py -m finpath.medallion --db data/finpath.db`. Schedule it after Silver report updates or periodically; a dashboard read also checks revision and a one-hour age limit. This local worker has no queue, distributed lock or admin authentication yet.

The agent workflow, injection boundaries, semantic SQL templates and dashboard spec are documented in `docs/DYNAMIC_DASHBOARD_ARCHITECTURE.md`. Drafts are stored with owner ID and one-hour expiry. Only recovery and anomaly metrics have approved Gold templates; other metrics return 422 at confirmation until their Silver events and templates exist.

PostgreSQL deployment schema, RLS and role grants are in `backend/migrations/001_medallion.sql`; the rollback-only privilege smoke script is `backend/migrations/security_smoke.sql`. See `docs/DB_SECURITY_MODEL.md` before using either. SQLite remains the only adapter wired to the demo API; PostgreSQL authorization is not active until a Postgres adapter and authenticated identity are connected.
