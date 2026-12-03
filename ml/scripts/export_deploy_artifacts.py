from __future__ import annotations

import argparse
import hashlib
import json
import shutil
from pathlib import Path


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def export(repository: Path, output: Path) -> dict:
    sources = {
        "behavior.joblib": repository
        / "ml/artifacts/v1_behavior_direction/final_conformal_bundle.joblib",
        "forecast.joblib": repository
        / "ml/artifacts/v2_forecast/forecast_bundle.joblib",
    }
    missing = [str(path) for path in sources.values() if not path.is_file()]
    if missing:
        raise FileNotFoundError("Missing trained artifacts: " + ", ".join(missing))
    output.mkdir(parents=True, exist_ok=True)
    files = {}
    for name, source in sources.items():
        destination = output / name
        shutil.copy2(source, destination)
        files[name] = {
            "sha256": sha256(destination),
            "bytes": destination.stat().st_size,
        }
    manifest = {
        "bundle_version": "finpath-ml-v3",
        "schema_version": "2.0",
        "feature_version": "direction-history-v2",
        "files": files,
    }
    (output / "manifest.json").write_text(
        json.dumps(manifest, indent=2), encoding="utf-8"
    )
    return manifest


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument(
        "--output",
        type=Path,
        default=Path("deploy/model_artifacts"),
    )
    args = parser.parse_args()
    repository = Path(__file__).resolve().parents[2]
    print(json.dumps(export(repository, args.output.resolve()), indent=2))


if __name__ == "__main__":
    main()
