# Triển khai bản thi

## Local

Nhánh `deploy` đã chứa bundle `behavior.joblib`, `forecast.joblib` và manifest SHA-256. Chạy `py backend/scripts/setup_local.py` để tạo `.env` bị Git ignore, rồi `docker compose --env-file .env.example up --build -d`. API tại `http://127.0.0.1:8080/api/health`; SQLite local nằm trong volume `finpath-data`. Khi train lại, xuất đồng bộ model và manifest bằng `py ml/scripts/export_deploy_artifacts.py --output deploy/model_artifacts`, xác minh checksum rồi mới commit cả ba file.

## Netlify + Render Free + Supabase

Frontend Vite chạy ở Netlify, FastAPI ở Render Free, dữ liệu Bronze/Silver/Gold ở Supabase PostgreSQL trong schema `finpath`. Backend là caller SQL duy nhất; trình duyệt không nhận database URL. Render Free dùng filesystem tạm nên model được tải và kiểm SHA-256 mỗi lần instance mới khởi động. Dịch vụ có thể ngủ khi không sử dụng; không hứa thời gian mở app tức thì.

1. Trong Supabase SQL Editor chạy `backend/migrations/002_contest_runtime.sql`. Bật RLS cho các bảng (SQL Editor có tùy chọn **Run and enable RLS**). Giữ schema `finpath` khỏi danh sách exposed schemas của Data API.
2. Trong `.env` bị Git ignore, thay `REPLACE_OWNER_PASSWORD` bằng mật khẩu database hiện tại của Supabase (percent-encode nếu có ký tự đặc biệt), và thay `REPLACE_RUNTIME_PASSWORD` ở dòng `FINPATH_RUNTIME_DB_PASSWORD` bằng mật khẩu mới cho role riêng. URL session pooler port 5432 và username đã điền sẵn; script sẽ tự đưa mật khẩu runtime vào `FINPATH_DATABASE_URL`. Chạy `py backend/scripts/provision_supabase.py`: script tạo role, cấp quyền/RLS và thử kết nối bằng role mới mà không in secret. Nếu role đã tồn tại, script giữ mật khẩu cũ; không tự đổi. **Chỉ đưa `FINPATH_DATABASE_URL` vào Render**; owner URL và mật khẩu gốc không đưa vào Render/Netlify/Git.
3. Image copy model từ `deploy/model_artifacts/` và kiểm SHA-256 theo `manifest.json` trước khi khởi động API. Không cần model URL cho bản demo ghim theo commit; URL HTTPS chỉ là fallback nếu sau này tách artifact khỏi image.
4. Kết nối repo/nhánh `deploy` với Render Blueprint `render.yaml`, điền database URL, user/admin identifiers và password hashes, `FINPATH_CORS_ORIGINS` là origin Netlify chính xác. Tạo hash bằng `py -m finpath.auth` trong `backend/`. `FINPATH_AUTH_SECRET` được Render tạo. Không đưa secret vào Git.
5. Tạo site Netlify từ nhánh `deploy`. Đặt `VITE_API_BASE_URL=https://<render-host>/api`, redeploy; `netlify.toml` build thư mục `frontend/` và hỗ trợ SPA fallback. Không đặt secret trong biến `VITE_`.
6. Xem `GET /api/health`, đăng nhập hai vai trò, thêm giao dịch tiền mặt, xem report, tạo dashboard, kiểm tra CORS và thử restart Render để xác nhận dữ liệu còn. `FINPATH_SEED_DEMO=true` seed một lần theo `finpath.seed_state`; dữ liệu admin demo là synthetic.

Cấu hình này dành cho cuộc thi và hai tài khoản demo, không mở đăng ký công khai. Cần backup PostgreSQL và kiểm tra lại checksum model sau mỗi lần train. API chưa có live PostgreSQL integration test vì cần credential runtime.

