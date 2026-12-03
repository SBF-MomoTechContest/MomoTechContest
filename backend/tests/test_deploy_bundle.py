import hashlib
import importlib.util
import json
from pathlib import Path

import pytest


REPOSITORY = Path(__file__).resolve().parents[2]
VERIFY_PATH = REPOSITORY / "deploy/verify_model_bundle.py"
SPEC = importlib.util.spec_from_file_location("verify_model_bundle", VERIFY_PATH)
MODULE = importlib.util.module_from_spec(SPEC)
assert SPEC.loader is not None
SPEC.loader.exec_module(MODULE)


def test_bundle_verifier_rejects_checksum_mismatch(tmp_path):
    behavior = tmp_path / "behavior.joblib"
    forecast = tmp_path / "forecast.joblib"
    behavior.write_bytes(b"behavior")
    forecast.write_bytes(b"forecast")
    manifest = {
        "bundle_version": "finpath-ml-v3",
        "schema_version": "2.0",
        "files": {
            "behavior.joblib": {"sha256": "wrong"},
            "forecast.joblib": {
                "sha256": hashlib.sha256(forecast.read_bytes()).hexdigest()
            },
        },
    }
    (tmp_path / "manifest.json").write_text(json.dumps(manifest), encoding="utf-8")
    with pytest.raises(ValueError, match="Checksum mismatch"):
        MODULE.verify(tmp_path)


@pytest.mark.skipif(
    not (REPOSITORY / "deploy/model_artifacts/manifest.json").is_file(),
    reason="generated deployment bundle is unavailable",
)
def test_exported_deployment_bundle_verifies():
    manifest = MODULE.verify(REPOSITORY / "deploy/model_artifacts")
    assert manifest["bundle_version"] == "finpath-ml-v3"
