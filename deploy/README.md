# FinPath deployment handoff

## 1. Tạo model bundle

Chạy sau khi các artifact ML đã được train và pass gate:

```powershell
ml\.venv\Scripts\python.exe ml\scripts\export_deploy_artifacts.py --output deploy\model_artifacts
```

Thư mục sinh ra gồm `behavior.joblib`, `forecast.joblib` và `manifest.json` chứa SHA-256.
Ba file serving này được ghim trong nhánh `deploy` để bản pull có thể chạy ngay cho demo cuộc thi.
Mỗi lần train lại phải export đồng thời cả model và manifest, chạy bước xác minh bên dưới rồi mới
commit. Không load file joblib từ nguồn không tin cậy.

Xác minh bundle độc lập:

```powershell
py deploy\verify_model_bundle.py deploy\model_artifacts
```

## 2. Build và chạy image

```powershell
docker build -t finpath-api:local .
docker run --rm -p 8000:8000 -v finpath-data:/app/data finpath-api:local
```

Hoặc dùng Compose:

```powershell
docker compose config
docker compose up --build -d
pwsh -File deploy\smoke.ps1
docker compose logs api
```

Kiểm tra `GET /health/live` và `GET /health/ready`. Readiness chỉ thành công khi model đã
được preload và checksum khớp manifest.

## 3. Biến môi trường bắt buộc

- `FINPATH_ML_ENABLED=1`
- `FINPATH_MODEL_DIR=/app/models`
- `FINPATH_MODEL_MANIFEST_PATH=/app/models/manifest.json`
- `FINPATH_DB_PATH=/app/data/finpath.db`

Các API key LLM là tùy chọn; fallback deterministic vẫn hoạt động khi không cấu hình.
Compose mặc định không forward bất kỳ API key nào từ `.env`. Khi deploy thật, inject secret
trực tiếp từ secret manager của nền tảng; không thêm key vào `compose.yaml` và không chạy
`docker compose config` trên cấu hình có secret dạng environment interpolation.

## 4. Giới hạn trước production thật

- Image hiện dùng một worker để tránh mỗi worker giữ thêm khoảng 17 MB artifact và state riêng.
- SQLite phù hợp demo/single instance. Multi-instance cần Postgres adapter và authentication.
- Các route `/v1/demo` không được public như production API.
- Bản production nên chuyển model artifact sang model registry/private object storage; binary trong
  repository chỉ phục vụ bundle demo đã ghim checksum.

## 5. Cấu hình bảo vệ container

Compose chạy non-root, drop toàn bộ Linux capabilities, bật `no-new-privileges`, đặt root
filesystem read-only và chỉ cho ghi vào volume `/app/data` cùng tmpfs `/tmp`. Giới hạn mặc định
là 1 CPU và 1 GB RAM. Đây là cấu hình demo single-instance, chưa thay thế authentication,
PostgreSQL/RLS hoặc secret manager.
