# Frontend — Momo Tech Contest

React + JavaScript + Vite + Tailwind CSS. Phần này do FE phụ trách; BE (Python) chỉ cần đọc mục **"Nối với Backend"**.

## Chạy

```powershell
# 1. Ở gốc repo: tạo file môi trường dùng chung cho FE và BE
Copy-Item .env.example .env

# 2. Chạy FE
cd frontend
npm install
npm run dev        # http://localhost:5173
```

Lệnh khác: `npm run build` (đóng gói), `npm run lint` (kiểm tra code).

## Cấu trúc

```
MomoTechContest/
├── .env.example        # mẫu biến môi trường CHUNG cho FE + BE
├── .env                # file thật (bị .gitignore)
└── frontend/
    ├── vite.config.js  # đọc .env ở gốc repo, proxy /api -> BE
    └── src/
        ├── App.jsx         # khai báo các route (trang)
        ├── config/env.js   # nơi duy nhất đọc biến môi trường
        ├── services/       # TOÀN BỘ chỗ gọi API nằm ở đây
        │   ├── apiClient.js
        │   └── exampleService.js   # mẫu: mỗi hàm = 1 endpoint
        ├── mocks/          # dữ liệu giả, cùng định dạng với dữ liệu BE
        ├── hooks/          # useAsync: lấy data/loading/error
        ├── pages/          # mỗi file = 1 màn hình
        └── components/     # thành phần giao diện dùng lại
```

## Luồng người dùng

```
/  (landing)  ->  /dang-nhap         -> người mới: /user/bat-dau/1 ... -> /user   |  người cũ: /user
               ->  /admin/dang-nhap   -> /admin
```
- `/` là landing, `/dang-nhap` đăng nhập người dùng (số điện thoại), `/admin/dang-nhap` đăng nhập quản trị (email). Cả ba chuyển từ `SBF_Landing_Login_Lowfi.html`.
- `/user/*` chỉ cho role `user`, `/admin/*` chỉ cho role `admin` (xem `src/layouts/RequireRole.jsx`). Chưa đăng nhập thì bị chuyển về trang đăng nhập; sai vai trò thì về trang chủ của vai trò đó.
- Muốn bỏ qua đăng nhập khi chỉnh giao diện: đặt `VITE_REQUIRE_LOGIN=false` trong `.env`.
- Bảng liệt kê mọi màn hình (kể cả bảng tình huống) nằm ở `/dev`.
- Chưa làm: Đăng ký, Quên mật khẩu, SSO công ty (nút có sẵn nhưng chưa hoạt động).

## Các màn hình (chuyển từ wireframe đã duyệt)

Hai ứng dụng:

- **User** (`/user/...`): bắt đầu (4 bước), Tổng quan, Kế hoạch, Gợi ý, Thử khoản chi/thu, Lịch sử, Báo cáo giao dịch, Cài đặt.
- **Admin** (`/admin/...`): Tổng quan, Tạo dashboard (3 bước), Dashboard đã lưu, Danh sách.
- Các tình huống đặc biệt và hộp thoại nằm ở `/user/tinh-huong/<id>` và `/admin/tinh-huong/<id>`.

Mỗi màn hình là một file trong `src/pages/user/` hoặc `src/pages/admin/`. Danh sách đường dẫn nằm ở `screens.js` cùng thư mục.
`src/config/apps.js` chứa thanh điều hướng, `src/layouts/AppShell.jsx` là khung chung.

**Lưu ý:** các file trang và `src/styles/sbf-user.css`, `sbf-admin.css` được **sinh tự động** từ file wireframe HTML. Số liệu hiện **để cứng trong giao diện** (đúng như wireframe), chưa lấy từ `src/services`. Khi nối BE, thay từng số liệu bằng dữ liệu từ service + mock. Chỉnh CSS thì sửa ở `src/styles/sbf-overrides.css`.

## Nối với Backend (dành cho BE)

1. **Dữ liệu giả → thật:** trong `.env` đặt `VITE_USE_MOCK=false`. Giao diện không cần sửa gì.
2. **Địa chỉ BE:** `BACKEND_URL` trong `.env` (mặc định `http://localhost:8000`). Khi dev, FE gọi `/api/...` và Vite tự chuyển sang BE, nên **không cần bật CORS lúc dev**. Khi triển khai thật thì BE cần bật CORS hoặc phục vụ FE cùng domain.
3. **Endpoint:** FE gọi `/api/<tên>`. Danh sách endpoint FE mong đợi nằm trong `src/services/*.js` (mỗi hàm có comment ghi endpoint, input, output). Định dạng dữ liệu mẫu nằm trong `src/mocks/*.js`.
4. **Hợp đồng API hiện có:**

| Endpoint | Method | Input | Output |
|---|---|---|---|
| `/api/health` | GET | — | `{ "status": "ok", "message": string }` |
| `/api/auth/login` | POST | `{ "role": "user" \| "admin", "identifier": string, "password": string }` (identifier = số điện thoại hoặc email công ty) | `{ "token": string, "role": "user" \| "admin", "name": string }`; sai thông tin trả HTTP 401 |

   Thêm endpoint mới: viết hàm trong `src/services/`, thêm dòng vào bảng trên, thêm dữ liệu mẫu trong `src/mocks/`.
5. **Muốn FE đổi định dạng:** sửa trong `src/services/` (chỗ duy nhất biết về API), không cần đụng `pages/`.

## Quy ước biến môi trường

- `VITE_...` → hiện ra trình duyệt, **không để bí mật**.
- Biến không có `VITE_` → chỉ BE dùng, FE không thấy (khóa API, mật khẩu...).
