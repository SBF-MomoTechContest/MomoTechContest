// Hộp thoại hiện ĐÈ LÊN trang gốc (thay cho nền mờ giả trong wireframe).
// Khóa: "<app>:<id hộp thoại>" -> id của trang nằm phía sau.
export const MODAL_PARENT = {
  'user:f2b': 'f2', // Thêm / sửa mục tiêu  -> Kế hoạch
  'user:f5a2': 'f5a', // Sắp ra mắt           -> Thử khoản chi/thu
  'user:f6b': 'f6', // Ngắt kết nối / Xoá dữ liệu -> Cài đặt
  'admin:a3b': 'a3', // Lưu dashboard        -> Dashboard động
  'admin:a5b': 'a5', // Đổi tên / Tạo bản sao -> Danh sách
}
// Trang có 2 hộp thoại: thêm ?m=1 hoặc ?m=2 vào đường dẫn để chọn hộp thoại nào hiện ra.
