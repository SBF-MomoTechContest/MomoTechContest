# Triển khai bản thi

1. Có sẵn hai artifact đã train trong `ml/artifacts/`. Chạy `py ml/scripts/export_deploy_artifacts.py --output deploy/model_artifacts` từ gốc repo. Script tạo hai file joblib và `manifest.json` với SHA-256; chúng bị Git ignore. Chỉ dùng artifact từ nguồn nội bộ đã kiểm tra.
2. Chạy `py backend/scripts/setup_local.py` để tạo `.env` bị ignore; đặt API key LLM nếu cần. Không đặt secret trong biến `VITE_`. Các model LLM có fallback local khi thiếu key.
3. Có Docker daemon: `docker compose --env-file .env.example up --build -d`. Flag `--env-file .env.example` chỉ tránh Compose diễn giải ký tự `$` trong hash của `.env`; `env_file` của service vẫn đọc `.env` ở chế độ raw.
4. Kiểm tra `http://127.0.0.1:8080/api/health`, đăng nhập và mở report bằng trình duyệt. Dữ liệu SQLite nằm ở volume `finpath-data`. Port mặc định chỉ bind loopback; nếu mở ra internet cần reverse proxy TLS, backup volume và quản lý secret của môi trường triển khai.

Image dùng một worker và chạy dưới user không đặc quyền. Startup dừng nếu thiếu artifact hoặc checksum không khớp. Chưa có Postgres adapter, RLS runtime, hệ thống tài khoản nhiều người, CI model registry và giám sát production. Không dùng cấu hình này như dịch vụ tài chính công khai nhiều tenant.

## Netlify + Render: bản thi trực tuyến

Kiến trúc hiện tại dùng Netlify cho Vite frontend, Render Docker web service cho FastAPI, và **Render persistent disk** cho SQLite Medallion cùng model đã kiểm checksum. PostgreSQL/Supabase chưa được nối vào runtime, nên đặt `DATABASE_URL` sẽ không lưu dữ liệu ở Supabase. Cấu hình này dành cho một instance và hai tài khoản thử nghiệm; không mở đăng ký nhiều người.

1. Tạo một nơi lưu riêng cho `behavior.joblib` và `forecast.joblib` từ `deploy/model_artifacts/` (ví dụ Supabase Storage). Không đưa model vào Git hoặc thư mục Netlify. Tạo hai URL HTTPS để Render tải xuống. Hash SHA-256 đã ghim trong `deploy/model-manifest.json`; thay model phải cập nhật manifest sau khi kiểm tra artifact mới.
2. Tạo site Netlify từ repo/nhánh `app-final` để lấy origin `https://<site>.netlify.app`. Build đầu tiên sẽ dừng có chủ đích vì chưa có API URL. Kết nối repo/nhánh `app-final` với Render Blueprint `render.yaml`. Blueprint tạo service `sbf-finpath-api` ở Singapore, gói có phí `0.5c-512mb` và disk `/data` 1 GB. Trước khi xác nhận thanh toán, xem giá hiện hành trong Render. Điền hai URL model, hai identifier, hai password hash, và `FINPATH_CORS_ORIGINS` là **origin chính xác** của site Netlify. Secret đăng nhập được Render tự sinh. Tạo hash mật khẩu bằng `py -m finpath.auth` trong `backend/`; không dán mật khẩu/hash vào Git.
3. Trong Netlify Environment variables đặt `VITE_API_BASE_URL=https://sbf-finpath-api.onrender.com/api` (thay bằng origin thực của Render), rồi redeploy. File `netlify.toml` ở root chỉ định build trong `frontend/`, publish `dist` và fallback SPA. Build sẽ dừng nếu thiếu hoặc sai URL này. Không đặt API key hoặc secret trong biến `VITE_`.
4. Kiểm tra `GET https://<render-host>/api/health`, mở URL Netlify, đăng nhập cả hai vai trò, nhập tiền mặt, mở report, thử kịch bản và tạo dashboard. Kiểm tra CORS preflight từ origin Netlify. Restart Render và xác nhận giao dịch vẫn còn. Sao lưu `/data/finpath.db` định kỳ bằng SQLite backup API rồi chuyển bản sao ra nơi lưu khác; không dựa vào khôi phục disk snapshot cho SQLite đang hoạt động.

Không dùng Render Free cho SQLite: filesystem của Free là tạm thời, disk chỉ có trên gói trả phí. Model URL có thể là signed URL nhưng phải còn hiệu lực ở lần tải đầu; model đã kiểm hash được giữ trên disk giữa các lần restart. Nếu disk bị thay hoặc xoá, cần URL mới để tải lại. FE và API chạy ở hai origin; CORS chỉ cho phép origin đã cấu hình. Đăng ký tự phục vụ hiện không được backend hỗ trợ.

`FINPATH_SEED_DEMO=true` nạp lịch sử giả cho tài khoản user và dữ liệu Silver tổng hợp giả cho admin đúng **một lần** trên disk mới. Dữ liệu admin là synthetic và được đánh dấu demo. Xoá dữ liệu qua ứng dụng không tự kích hoạt seed lại. Nếu muốn phục vụ dữ liệu thật, tắt biến này và chuyển admin Gold mode sang live theo `backend/scripts/seed_admin_cohort.py --mode live` sau khi có dữ liệu thật.
