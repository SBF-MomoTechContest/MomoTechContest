# SBF · Momo Tech Contest

Ứng dụng web quản lý giao dịch thủ công và thử kịch bản thu/chi. Backend dùng FastAPI, SQLite Medallion (Bronze → Silver → Gold) và model CoFinFAD chạy local. Admin tạo dashboard tổng hợp từ câu hỏi; query chỉ lấy từ SQL template đã duyệt, với ngưỡng bảo vệ 50 người cho mỗi ô.

## Chạy thử

Xem [hướng dẫn backend](backend/README.md) để tạo `.env`, cài package và khởi động bản build cùng origin. Xem [hướng dẫn container](deploy/README.md) để tạo model bundle, kiểm tra checksum và chạy Compose. API health: `/api/health` ở bản build.

## Trạng thái bản thi

Các luồng chính đã nối FE ↔ BE: đăng nhập user/admin, giao dịch, một mục tiêu, báo cáo và kịch bản từ model thật, dashboard mặc định/động, lưu và mở lại dashboard, xoá dữ liệu. Nếu lịch sử chưa đủ, report trả trạng thái thiếu dữ liệu. Dashboard chặn số liệu khi cohort dưới 50 người. Cấu hình mặc định chỉ có một user và một admin thử nghiệm, nên dashboard từ dữ liệu local thường hiển thị trạng thái bị chặn.

Đây là bản thi một instance; chưa có kết nối ngân hàng, thông báo tự động, hệ thống tài khoản nhiều người hoặc Postgres runtime. Model v2 không ước lượng ngày hoàn thành mục tiêu. Các route wireframe chưa triển khai chỉ có trong Vite dev, không có trong build production.
