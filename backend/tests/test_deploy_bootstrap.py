"""The deploy gate must never run an unverified model bundle."""
import importlib.util
import json
from pathlib import Path

import pytest


def _bootstrap():
    path = Path(__file__).resolve().parents[2] / "deploy" / "bootstrap.py"
    spec = importlib.util.spec_from_file_location("deploy_bootstrap", path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def test_bootstrap_accepts_only_pinned_local_artifacts(monkeypatch, tmp_path):
    module = _bootstrap()
    directory = tmp_path / "models"
    directory.mkdir()
    files = {"behavior.joblib": b"behavior", "forecast.joblib": b"forecast"}
    import hashlib
    manifest = {"files": {name: {"sha256": hashlib.sha256(content).hexdigest()} for name, content in files.items()}}
    manifest_path = tmp_path / "manifest.json"
    manifest_path.write_text(json.dumps(manifest), encoding="utf-8")
    for name, content in files.items():
        (directory / name).write_bytes(content)
    monkeypatch.setenv("FINPATH_MODEL_DIR", str(directory))
    monkeypatch.setenv("FINPATH_MODEL_MANIFEST_PATH", str(manifest_path))
    module.ensure_models()
    (directory / "forecast.joblib").write_bytes(b"tampered")
    with pytest.raises(RuntimeError, match="FINPATH_FORECAST_MODEL_URL"):
        module.ensure_models()
