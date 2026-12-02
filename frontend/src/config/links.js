// BẢNG ĐIỀU HƯỚNG: nút/dòng nào bấm vào thì sang trang nào.
// Khóa là chữ hiển thị của phần tử (nút, dòng, thẻ):
//   'Xem báo cáo'      -> khớp đúng toàn bộ chữ
//   'Khoản chi14:32*'  -> khớp phần đầu (kết thúc bằng *)
//   /›$/               -> biểu thức chính quy (ví dụ: dòng có mũi tên ở cuối)
// Giá trị là đường dẫn (xem screens.js). Muốn nối thêm nút: thêm một dòng vào đúng màn hình.

const U = '/user'
const A = '/admin'

// Áp dụng cho MỌI màn hình của app
export const GLOBAL_LINKS = {
  user: [['+ Thử khoản chi/thu', `${U}/thu-khoan`]],
  admin: [],
}

// Theo từng màn hình: khóa là "<app>:<id>", id lấy từ screens.js
export const SCREEN_LINKS = {
  // ---- User: bắt đầu ----
  'user:f0a': [
    ['Tiếp tục', `${U}/bat-dau/2`],
    ['SBF đọc những gì?', `${U}/bat-dau/2`],
    ['Thoát để sau', U],
  ],
  'user:f0b': [
    ['Tôi đã kết nối xong', `${U}/bat-dau/3`],
    ['Để sau', `${U}/bat-dau/3`],
    ['Quay lại', `${U}/bat-dau/1`],
  ],
  'user:f0p': [
    ['Tiếp tục', `${U}/bat-dau/4`],
    ['Bỏ qua', `${U}/bat-dau/4`],
  ],
  'user:f0c': [
    ['Lưu mục tiêu & vào Tổng quan', U],
    ['Để sau, vào Tổng quan', U],
  ],

  // ---- User: các trang chính ----
  'user:f1': [
    ['Xem báo cáo', `${U}/lich-su/bao-cao`],
    ['Xem kế hoạch', `${U}/ke-hoach`],
    ['Xem tất cả', `${U}/lich-su`],
    ['Khoản chiHôm nayCần xác nhận*', `${U}/lich-su/xac-nhan`], // khoản cần xác nhận -> bước xác nhận
    ['Khoản chiHôm nay*', `${U}/lich-su/bao-cao`],
  ],
  'user:f1b': [
    ['Thêm mục tiêu', `${U}/ke-hoach`],
    ['Xem lịch sử', `${U}/lich-su`],
    ['Thử khoản chi/thu', `${U}/thu-khoan`],
  ],
  'user:f2': [
    ['+ Thêm mục tiêu', `${U}/tinh-huong/f2b`],
    ['Sửa', `${U}/tinh-huong/f2b`],
    ['Xem thêm gợi ý ›', `${U}/ke-hoach/goi-y`],
    [/›$/, `${U}/lich-su/bao-cao`],
  ],
  'user:f2b': [
    ['✕', `${U}/ke-hoach`],
    ['Huỷ', `${U}/ke-hoach`],
    ['Lưu mục tiêu', `${U}/ke-hoach`],
  ],
  'user:f2c': [
    ['‹ Về Kế hoạch', `${U}/ke-hoach`],
    ['Thử phương án', `${U}/thu-khoan`],
    ['Sửa mục tiêu', `${U}/tinh-huong/f2b`],
  ],
  'user:f3': [
    ['Xác nhận', `${U}/lich-su/xac-nhan`],
    [/›$/, `${U}/lich-su/bao-cao`],
  ],
  'user:confirm': [
    ['Xác nhận & phân tích', `${U}/lich-su/bao-cao`],
    ['‹ Về Lịch sử', `${U}/lich-su`],
  ],
  'user:f4': [
    ['‹ Về Lịch sử', `${U}/lich-su`],
    ['Điều chỉnh kế hoạch', `${U}/ke-hoach/goi-y`],
    ['Đã hiểu', `${U}/lich-su`],
  ],
  'user:f4b': [
    ['Xem lịch sử', `${U}/lich-su`],
    ['Xem kế hoạch', `${U}/ke-hoach`],
    ['Điều chỉnh kế hoạch', `${U}/ke-hoach/goi-y`],
    ['Thêm mục tiêu để xem thời gian đạt mục tiêu', `${U}/ke-hoach`],
    ['Đã hiểu', `${U}/lich-su`],
  ],
  'user:f5a': [
    ['Xem tác động', `${U}/thu-khoan/ket-qua`],
    ['+ Thêm khoản thứ*', `${U}/tinh-huong/f5a2`],
  ],
  'user:f5a2': [['Đã hiểu', `${U}/thu-khoan`]],
  'user:f5b': [
    ['Chọn', `${U}/tinh-huong/f2b`],
    ['Thử', `${U}/thu-khoan`],
  ],
  'user:f5c': [
    ['Xem lịch sử', `${U}/lich-su`],
    ['Thêm mục tiêu', `${U}/ke-hoach`],
  ],
  'user:f6': [
    ['+ Thêm ứng dụng', `${U}/bat-dau/2`],
    ['Mở hướng dẫn', `${U}/bat-dau/2`],
    ['Kiểm tra', `${U}/bat-dau/2`],
    ['Ngắt kết nối', `${U}/tinh-huong/f6b?m=1`],
    ['Xoá dữ liệu', `${U}/tinh-huong/f6b?m=2`],
  ],
  'user:f6b': [
    ['Huỷ', `${U}/cai-dat`],
    ['Ngắt kết nối', `${U}/cai-dat`],
    ['Xoá vĩnh viễn', `${U}/cai-dat`],
  ],

  // ---- Admin ----
  'admin:a1': [['Tạo dashboard từ câu hỏi', `${A}/tao-dashboard/xac-nhan`]],
  'admin:a2a': [['Tiếp tục ›', `${A}/tao-dashboard/xac-nhan`]],
  'admin:a2b': [
    ['Dựng dashboard ›', `${A}/tao-dashboard/ket-qua`],
    ['‹ Sửa câu hỏi', `${A}/tao-dashboard`],
  ],
  'admin:a3': [['Lưu dashboard', `${A}/tinh-huong/a3b`]],
  'admin:a3b': [
    ['✕', `${A}/tao-dashboard/ket-qua`],
    ['Huỷ', `${A}/tao-dashboard/ket-qua`],
    ['Lưu', `${A}/da-luu`],
  ],
  'admin:a4': [
    ['+ Tạo dashboard', `${A}/tao-dashboard`],
    ['+ Dashboard mới', `${A}/tao-dashboard`],
    ['Mở', `${A}/tao-dashboard/ket-qua`],
    ['Đổi tên', `${A}/tinh-huong/a5b?m=1`],
  ],
  'admin:a5': [
    ['Mở', `${A}/tao-dashboard/ket-qua`],
    ['Đổi tên', `${A}/tinh-huong/a5b?m=1`],
    ['Tạo bản sao', `${A}/tinh-huong/a5b?m=2`],
  ],
  'admin:a5b': [
    ['Huỷ', `${A}/danh-sach`],
    ['Lưu', `${A}/danh-sach`],
    ['Tạo bản sao', `${A}/danh-sach`],
  ],
}
