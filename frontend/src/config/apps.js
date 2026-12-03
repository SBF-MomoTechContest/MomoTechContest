import { adminScreens } from '../pages/admin/screens.js'
import { userExtraScreens } from '../pages/user/extraScreens.js'
import { userScreens } from '../pages/user/screens.js'

// Cấu hình hai ứng dụng: User (người dùng) và Admin (quản trị).
// Muốn thêm mục vào thanh điều hướng: thêm một dòng vào "nav" (key phải khớp trường "nav" trong screens.js).
export const APPS = {
  user: {
    scope: 'sbf-user',
    label: 'User',
    base: '/user',
    brandSmall: null,
    tagline: 'Super Best Friend · Simply Better Finance',
    avatar: 'AN',
    topRight: 'Tài khoản thử nghiệm',
    footer: null,
    nav: [
      { key: 'home', label: 'Tổng quan', to: '/user' },
      { key: 'plan', label: 'Kế hoạch', to: '/user/ke-hoach' },
      { key: 'try', label: 'Thử khoản chi/thu', to: '/user/thu-khoan' },
      { key: 'hist', label: 'Lịch sử giao dịch', to: '/user/lich-su' },
      { key: 'set', label: 'Cài đặt', to: '/user/cai-dat' },
    ],
    screens: [...userScreens, ...userExtraScreens],
  },
  admin: {
    scope: 'sbf-admin',
    label: 'Admin',
    base: '/admin',
    brandSmall: 'Quản trị',
    tagline: '',
    avatar: 'AD',
    topRight: 'Quản trị viên',
    footer:
      'Dữ liệu trên trang này được tổng hợp và ẩn danh. SBF không hiển thị thông tin của từng người dùng.',
    nav: [
      { key: 'ov', label: 'Tổng quan', to: '/admin' },
      { key: 'new', label: 'Tạo Dashboard', to: '/admin/tao-dashboard' },
      { key: 'saved', label: 'Dashboard đã lưu', to: '/admin/da-luu' },
      { key: 'all', label: 'Danh sách Dashboard', to: '/admin/danh-sach' },
    ],
    screens: adminScreens,
  },
}
