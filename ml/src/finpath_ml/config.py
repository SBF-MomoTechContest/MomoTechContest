from dataclasses import dataclass
from pathlib import Path


@dataclass(frozen=True)
class Paths:
    root: Path
    raw: Path
    processed: Path
    artifacts: Path

    @classmethod
    def from_ml_root(cls, root: str | Path) -> "Paths":
        root = Path(root).resolve()
        return cls(
            root=root,
            raw=root / "data" / "raw",
            processed=root / "data" / "processed",
            artifacts=root / "artifacts",
        )

    def create(self) -> None:
        for path in (self.raw, self.processed, self.artifacts):
            path.mkdir(parents=True, exist_ok=True)


def find_ml_root(start: str | Path | None = None) -> Path:
    current = Path(start or Path.cwd()).resolve()
    for candidate in (current, *current.parents):
        if (candidate / "pyproject.toml").exists() and (candidate / "src" / "finpath_ml").exists():
            return candidate
        nested = candidate / "ml"
        if (nested / "pyproject.toml").exists() and (nested / "src" / "finpath_ml").exists():
            return nested
    raise FileNotFoundError("Cannot find the FinPath ml root from the current working directory")

