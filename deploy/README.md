# Triển khai bản thi

1. Có sẵn hai artifact đã train trong `ml/artifacts/`. Chạy `py ml/scripts/export_deploy_artifacts.py --output deploy/model_artifacts` từ gốc repo. Script tạo hai file joblib và `manifest.json` với SHA-256; chúng bị Git ignore. Chỉ dùng artifact từ nguồn nội bộ đã kiểm tra.
2. Chạy `py backend/scripts/setup_local.py` để tạo `.env` bị ignore; đặt API key LLM nếu cần. Không đặt secret trong biến `VITE_`. Các model LLM có fallback local khi thiếu key.
3. Có Docker daemon: `docker compose --env-file .env.example up --build -d`. Flag `--env-file .env.example` chỉ tránh Compose diễn giải ký tự `$` trong hash của `.env`; `env_file` của service vẫn đọc `.env` ở chế độ raw.
4. Kiểm tra `http://127.0.0.1:8080/api/health`, đăng nhập và mở report bằng trình duyệt. Dữ liệu SQLite nằm ở volume `finpath-data`. Port mặc định chỉ bind loopback; nếu mở ra internet cần reverse proxy TLS, backup volume và quản lý secret của môi trường triển khai.

Image dùng một worker và chạy dưới user không đặc quyền. Startup dừng nếu thiếu artifact hoặc checksum không khớp. Chưa có Postgres adapter, RLS runtime, hệ thống tài khoản nhiều người, CI model registry và giám sát production. Không dùng cấu hình này như dịch vụ tài chính công khai nhiều tenant.
