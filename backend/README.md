# FinPath backend

Ứng dụng cuộc thi dùng FastAPI, SQLite một instance, model inference từ artifact nội bộ và FE build cùng origin. Các route `/v1/demo` có xác thực bearer: user chỉ đọc và sửa dữ liệu của mình, admin chỉ thao tác dashboard tổng hợp. Tên route `demo` được giữ để phản ánh phạm vi cuộc thi.

## Chạy local

Từ gốc repository:

```powershell
py -m pip install -e "./backend[test]" -e ./ml
py backend/scripts/setup_local.py
cd frontend
npm ci
npm run build
cd ../backend
py -m uvicorn finpath.serve:app --host 127.0.0.1 --port 8080
```

`setup_local.py` tạo hai tài khoản thử nghiệm trong `.env` bị Git ignore và in mật khẩu một lần. Model cần hai artifact tại `ml/artifacts/v1_behavior_direction/final_conformal_bundle.joblib` và `ml/artifacts/v2_forecast/forecast_bundle.joblib`. Chạy `py ml/scripts/export_deploy_artifacts.py --output deploy/model_artifacts` để tạo bundle có manifest checksum cho container.

FE dev: `npm run dev -- --host 127.0.0.1` trong `frontend/`, backend: `py -m uvicorn finpath.api:app --host 127.0.0.1 --port 8000` trong `backend/`. Vite proxy `/api` tới backend. Bản build production dùng `finpath.serve:app` ở cổng 8080 và `/api/health`.

Để nạp lịch sử giả 90 ngày cho `contest-user`, chạy `py backend/scripts/seed_demo_history.py` từ gốc repo. Script chỉ thêm giao dịch có source `demo:*`, không xoá dữ liệu cũ và dùng idempotency key cố định theo ngày/loại. Dùng `--as-of YYYY-MM-DD` để cố định ngày kết thúc khi tái hiện cùng một bộ dữ liệu; lần chạy lại cùng ngày không tạo bản ghi trùng. Đây là dữ liệu tổng hợp VND phục vụ demo, không phải giao dịch từ CoFinFAD.

Chạy `py -m pytest backend/tests ml/tests -q -p no:cacheprovider` từ gốc repository. Các test artifact thật tự skip nếu chưa có artifact.

## Luồng dữ liệu và an toàn

- Bronze giữ envelope giao dịch đã chuẩn hoá; Silver giữ facts của report thật; Gold lưu dashboard theo template SQL cố định và revision. Một dashboard được refresh khi dữ liệu Silver đổi hoặc snapshot quá một giờ.
- Câu hỏi admin được kiểm tra injection/PII trước khi model phân tích. Model chỉ nhận intent, metric, cohort, thời gian hoặc enum copy. Không gửi giao dịch, tên mục tiêu, ID người dùng hay số liệu cá nhân ra model ngoài.
- Admin xác nhận đúng plan đã lưu trong draft. Server chỉ biên dịch query từ allowlist và dùng tham số, không chạy SQL do model sinh. Toàn bộ snapshot bị chặn khi một ô có ít hơn 50 người.
- Report có frame cố định và facts có schema. LLM chỉ chọn một trong hai câu đã duyệt cho từng section, không tạo số liệu hoặc lời khuyên tự do. Trường không có dữ liệu bị ẩn.
- Tài khoản dùng PBKDF2, token HMAC có hạn 8 giờ, phân quyền tại API; login bị giới hạn 5 lần sai trong 60 giây theo nguồn và định danh.

Người dùng có thể thêm khoản thu hoặc chi tiền mặt tại **Lịch sử giao dịch**, chọn số tiền và ngày giờ thực tế theo giờ địa phương. FE gửi thời điểm có múi giờ qua `POST /v1/demo/users/{user_id}/transactions` với `source=manual_cash`; backend từ chối thời điểm tương lai và lưu giao dịch theo khóa idempotency để tránh tạo bản ghi trùng khi thử lại.

Giới hạn hiện tại: một user và một admin thử nghiệm, nhập giao dịch thủ công, một mục tiêu, SQLite một instance. Model v2 không ước lượng ngày hoàn thành mục tiêu; metric legacy `recovery_days` chỉ có dữ liệu từ report v1 cũ. Dashboard mặc định dùng tác động và mức bất thường của v2. Docker CLI có nhưng cần Docker daemon để build; xem [hướng dẫn triển khai](../deploy/README.md).
