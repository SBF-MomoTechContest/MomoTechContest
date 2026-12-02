// Nơi DUY NHẤT đọc biến môi trường ở FE.
// Các biến lấy từ file .env ở GỐC REPO. Chỉ biến bắt đầu bằng VITE_ mới tới được trình duyệt.

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api'

// true  -> dùng dữ liệu giả trong src/mocks (chưa cần BE)
// false -> gọi API thật của BE
export const USE_MOCK = import.meta.env.VITE_USE_MOCK !== 'false'

// true  -> /user/* và /admin/* bắt buộc đăng nhập đúng vai trò
// false -> bỏ qua đăng nhập (tiện khi đang chỉnh giao diện)
export const REQUIRE_LOGIN = import.meta.env.VITE_REQUIRE_LOGIN !== 'false'
