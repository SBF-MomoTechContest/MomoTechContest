from __future__ import annotations

import hashlib
import json
import sys
from pathlib import Path


REQUIRED_FILES = ("behavior.joblib", "forecast.joblib")


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def verify(bundle: Path) -> dict:
    manifest_path = bundle / "manifest.json"
    if not manifest_path.is_file():
        raise FileNotFoundError(f"Missing model manifest: {manifest_path}")
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    if manifest.get("schema_version") != "2.0":
        raise ValueError("Unsupported model schema version")
    if manifest.get("bundle_version") != "finpath-ml-v3":
        raise ValueError("Unexpected model bundle version")
    entries = manifest.get("files", {})
    for name in REQUIRED_FILES:
        path = bundle / name
        if not path.is_file() or path.stat().st_size == 0:
            raise FileNotFoundError(f"Missing model artifact: {path}")
        expected = entries.get(name, {}).get("sha256")
        if not expected:
            raise ValueError(f"Missing checksum for {name}")
        actual = sha256(path)
        if actual != expected:
            raise ValueError(f"Checksum mismatch for {name}")
    return manifest


if __name__ == "__main__":
    target = Path(sys.argv[1] if len(sys.argv) > 1 else "deploy/model_artifacts")
    verified = verify(target)
    print(
        f"verified {verified['bundle_version']} "
        f"({', '.join(REQUIRED_FILES)})"
    )
