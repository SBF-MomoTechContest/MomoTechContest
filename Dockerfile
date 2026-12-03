FROM python:3.12-slim AS builder

ENV PIP_DISABLE_PIP_VERSION_CHECK=1 \
    PIP_NO_CACHE_DIR=1

WORKDIR /build

COPY ml/pyproject.toml /build/ml/pyproject.toml
COPY ml/src /build/ml/src
COPY backend/pyproject.toml /build/backend/pyproject.toml
COPY backend/finpath /build/backend/finpath

RUN python -m pip wheel --wheel-dir /wheels /build/ml /build/backend


FROM python:3.12-slim AS runtime

ARG APP_VERSION=dev
ARG VCS_REF=unknown

LABEL org.opencontainers.image.title="FinPath API" \
      org.opencontainers.image.version="${APP_VERSION}" \
      org.opencontainers.image.revision="${VCS_REF}"

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1 \
    FINPATH_ML_ENABLED=1 \
    FINPATH_MODEL_DIR=/app/models \
    FINPATH_MODEL_MANIFEST_PATH=/app/models/manifest.json \
    FINPATH_DB_PATH=/app/data/finpath.db \
    HOME=/tmp

RUN apt-get update \
    && apt-get install --no-install-recommends --yes libgomp1 \
    && rm -rf /var/lib/apt/lists/* \
    && useradd --create-home --uid 10001 --shell /usr/sbin/nologin finpath

WORKDIR /app

COPY --from=builder /wheels /wheels
RUN python -m pip install --no-cache-dir /wheels/* \
    && rm -rf /wheels

COPY deploy/model_artifacts /app/models
COPY deploy/verify_model_bundle.py /app/verify_model_bundle.py
RUN python /app/verify_model_bundle.py /app/models \
    && mkdir -p /app/data \
    && chown -R finpath:finpath /app/data /app/models

USER 10001:10001
EXPOSE 8000

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
    CMD python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8000/health/ready', timeout=3)"

CMD ["uvicorn", "finpath.api:app", "--host", "0.0.0.0", "--port", "8000", "--workers", "1", "--proxy-headers"]
