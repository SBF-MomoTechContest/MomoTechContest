FROM node:22-alpine AS web
WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm ci --no-audit --no-fund
COPY frontend/ ./
RUN npm run build

FROM python:3.12-slim AS runtime
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 FINPATH_ML_ENABLED=true FINPATH_DB_PATH=/data/finpath.db FINPATH_MODEL_DIR=/app/models FINPATH_MODEL_MANIFEST_PATH=/app/models/manifest.json
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends libgomp1 && rm -rf /var/lib/apt/lists/*
COPY backend/pyproject.toml backend/pyproject.toml
COPY backend/finpath backend/finpath
COPY backend/scripts backend/scripts
COPY ml/pyproject.toml ml/pyproject.toml
COPY ml/src ml/src
RUN pip install --no-cache-dir 'numpy>=1.26,<3' 'pandas>=2.1,<3' 'scikit-learn>=1.4,<2' 'joblib>=1.3,<2' 'lightgbm>=4.3,<5' && \
    pip install --no-cache-dir -e ./ml --no-deps && \
    pip install --no-cache-dir -e './backend[postgres]'
COPY --from=web /app/frontend/dist /app/frontend/dist
COPY deploy/bootstrap.py deploy/model-manifest.json /app/deploy/
COPY deploy/model_artifacts/behavior.joblib deploy/model_artifacts/forecast.joblib /app/models/
RUN mkdir -p /data /app/models && useradd --create-home --uid 10001 finpath && chown -R finpath:finpath /data
USER finpath
EXPOSE 8080
CMD ["python", "/app/deploy/bootstrap.py"]
