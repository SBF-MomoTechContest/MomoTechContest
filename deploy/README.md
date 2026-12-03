# Triển khai bản thi

## Local

Xuất model bằng `py ml/scripts/export_deploy_artifacts.py --output deploy/model_artifacts`, chạy `py backend/scripts/setup_local.py` để tạo `.env` bị Git ignore, rồi `docker compose --env-file .env.example up --build -d`. API tại `http://127.0.0.1:8080/api/health`; SQLite local nằm trong volume `finpath-data`.

## Netlify + Render Free + Supabase

Frontend Vite chạy ở Netlify, FastAPI ở Render Free, dữ liệu Bronze/Silver/Gold ở Supabase PostgreSQL trong schema `finpath`. Backend là caller SQL duy nhất; trình duyệt không nhận database URL. Render Free dùng filesystem tạm nên model được tải và kiểm SHA-256 mỗi lần instance mới khởi động. Dịch vụ có thể ngủ khi không sử dụng; không hứa thời gian mở app tức thì.

1. Trong Supabase SQL Editor chạy `backend/migrations/002_contest_runtime.sql`. Bật RLS cho các bảng (SQL Editor có tùy chọn **Run and enable RLS**). Giữ schema `finpath` khỏi danh sách exposed schemas của Data API.
2. Trong `.env` bị Git ignore, đặt `FINPATH_SUPABASE_ADMIN_URL` (URL PostgreSQL owner lấy từ Supabase Connect), `FINPATH_RUNTIME_DB_PASSWORD` (mật khẩu mới cho role riêng), và `FINPATH_DATABASE_URL` (session pooler port 5432, username `finpath_runtime.<project-ref>`, cùng mật khẩu mới). Cả hai URL dùng `sslmode=require`; percent-encode mật khẩu trong URL nếu có ký tự đặc biệt. Chạy `py backend/scripts/provision_supabase.py`: script tạo role, cấp quyền/RLS và thử kết nối bằng role mới mà không in secret. Nếu role đã tồn tại, script giữ mật khẩu cũ; không tự đổi. **Chỉ đưa `FINPATH_DATABASE_URL` vào Render**; owner URL và mật khẩu gốc không đưa vào Render/Netlify/Git.
3. Upload `behavior.joblib` và `forecast.joblib` từ `deploy/model_artifacts/` vào bucket riêng tư. Render cần hai URL HTTPS tải được tại **mọi lần khởi động mới**. Với signed URL có hạn, phải gia hạn trước khi hết hạn và cập nhật env Render; bucket private không thể dùng URL public. Hash kiểm soát artifact nằm trong `deploy/model-manifest.json`.
4. Kết nối repo/nhánh `app-final` với Render Blueprint `render.yaml`, điền database URL, model URLs, user/admin identifiers và password hashes, `FINPATH_CORS_ORIGINS` là origin Netlify chính xác. Tạo hash bằng `py -m finpath.auth` trong `backend/`. `FINPATH_AUTH_SECRET` được Render tạo. Không đưa secret vào Git.
5. Tạo site Netlify từ nhánh `app-final`. Đặt `VITE_API_BASE_URL=https://<render-host>/api`, redeploy; `netlify.toml` build thư mục `frontend/` và hỗ trợ SPA fallback. Không đặt secret trong biến `VITE_`.
6. Xem `GET /api/health`, đăng nhập hai vai trò, thêm giao dịch tiền mặt, xem report, tạo dashboard, kiểm tra CORS và thử restart Render để xác nhận dữ liệu còn. `FINPATH_SEED_DEMO=true` seed một lần theo `finpath.seed_state`; dữ liệu admin demo là synthetic.

Cấu hình này dành cho cuộc thi và hai tài khoản demo, không mở đăng ký công khai. Cần backup PostgreSQL và kế hoạch gia hạn URL model trước khi demo. API chưa có live PostgreSQL integration test vì cần credential runtime.

