# MomoTechContest

FinPath analyzes transaction history with a direction-only ML pipeline and exposes fixed user
reports plus controlled admin dashboards.

## Local ML-enabled API

```powershell
ml\.venv\Scripts\python.exe ml\scripts\export_deploy_artifacts.py --output deploy\model_artifacts
$env:FINPATH_ML_ENABLED="1"
$env:FINPATH_MODEL_DIR=(Resolve-Path "deploy\model_artifacts").Path
$env:FINPATH_MODEL_MANIFEST_PATH=(Resolve-Path "deploy\model_artifacts\manifest.json").Path
ml\.venv\Scripts\python.exe -m uvicorn finpath.api:app --host 127.0.0.1 --port 8000
```

Deployment steps and remaining production gates are in
[`docs/ML_BE_DEPLOY_PLAN.md`](docs/ML_BE_DEPLOY_PLAN.md).
