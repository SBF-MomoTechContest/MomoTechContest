// Danh sách màn hình ADMIN: đường dẫn, mục điều hướng và component. Thêm màn hình mới = thêm một dòng ở đây.
import Overview from './Overview.jsx'
import OverviewStates from './OverviewStates.jsx'
import CreateAsk from './CreateAsk.jsx'
import CreateConfirm from './CreateConfirm.jsx'
import CreateStates from './CreateStates.jsx'
import DashboardView from './DashboardView.jsx'
import SaveDashboardModal from './SaveDashboardModal.jsx'
import SavedDashboards from './SavedDashboards.jsx'
import DashboardList from './DashboardList.jsx'
import RenameCopyModals from './RenameCopyModals.jsx'

export const adminScreens = [
  {
    id: "a1",
    path: "/admin",
    kind: "main", // main = trang chính | state = tình huống / hộp thoại
    nav: "ov",
    title: "Tổng quan",
    plain: false, // true = không có sidebar (màn hình bắt đầu)
    rel: false, // true = có lớp phủ hộp thoại
    caption: "A1 · Tổng quan",
    description: "Lọc thời gian · 4 chỉ số · xu hướng · nhóm bị ảnh hưởng · phân bố thời gian phục hồi.",
    Component: Overview,
  },
  {
    id: "a1b",
    path: "/admin/tinh-huong/a1b",
    kind: "state", // main = trang chính | state = tình huống / hộp thoại
    nav: "ov",
    title: "Tổng quan",
    plain: false, // true = không có sidebar (màn hình bắt đầu)
    rel: false, // true = có lớp phủ hộp thoại
    caption: "A1b · Tổng quan — trạng thái đặc biệt",
    description: "Đang tải · nhóm quá nhỏ · lỗi tải.",
    Component: OverviewStates,
  },
  {
    id: "a2a",
    path: "/admin/tao-dashboard",
    kind: "main", // main = trang chính | state = tình huống / hộp thoại
    nav: "new",
    title: "Tạo Dashboard",
    plain: false, // true = không có sidebar (màn hình bắt đầu)
    rel: false, // true = có lớp phủ hộp thoại
    caption: "A2a · Tạo dashboard — đặt câu hỏi",
    description: "Bước 1/3.",
    Component: CreateAsk,
  },
  {
    id: "a2b",
    path: "/admin/tao-dashboard/xac-nhan",
    kind: "main", // main = trang chính | state = tình huống / hộp thoại
    nav: "new",
    title: "Tạo Dashboard",
    plain: false, // true = không có sidebar (màn hình bắt đầu)
    rel: false, // true = có lớp phủ hộp thoại
    caption: "A2b · Tạo dashboard — xác nhận câu hỏi",
    description: "Bước 2/3. Bấm vào phần gạch chân để sửa. SQL ở dạng chỉ đọc, thu gọn được.",
    Component: CreateConfirm,
  },
  {
    id: "a2c",
    path: "/admin/tinh-huong/a2c",
    kind: "state", // main = trang chính | state = tình huống / hộp thoại
    nav: "new",
    title: "Tạo Dashboard",
    plain: false, // true = không có sidebar (màn hình bắt đầu)
    rel: false, // true = có lớp phủ hộp thoại
    caption: "A2c · Tạo dashboard — các tình huống",
    description: "Câu hỏi thiếu · nhóm nhỏ · không được phép · chưa có chỉ số · quá lớn · đang dựng.",
    Component: CreateStates,
  },
  {
    id: "a3",
    path: "/admin/tao-dashboard/ket-qua",
    kind: "main", // main = trang chính | state = tình huống / hộp thoại
    nav: "new",
    title: "Tạo Dashboard › Dashboard động",
    plain: false, // true = không có sidebar (màn hình bắt đầu)
    rel: false, // true = có lớp phủ hộp thoại
    caption: "A3 · Dashboard động",
    description: "Sửa bộ lọc, đổi kiểu biểu đồ, thêm khối, lưu.",
    Component: DashboardView,
  },
  {
    id: "a3b",
    path: "/admin/tinh-huong/a3b",
    kind: "state", // main = trang chính | state = tình huống / hộp thoại
    nav: "new",
    title: "Tạo Dashboard › Dashboard động",
    plain: false, // true = không có sidebar (màn hình bắt đầu)
    rel: true, // true = có lớp phủ hộp thoại
    caption: "A3b · Lưu dashboard",
    description: "Hộp thoại khi bấm \"Lưu dashboard\".",
    Component: SaveDashboardModal,
  },
  {
    id: "a4",
    path: "/admin/da-luu",
    kind: "main", // main = trang chính | state = tình huống / hộp thoại
    nav: "saved",
    title: "Dashboard đã lưu",
    plain: false, // true = không có sidebar (màn hình bắt đầu)
    rel: false, // true = có lớp phủ hộp thoại
    caption: "A4 · Dashboard đã lưu",
    description: "Của riêng bạn. Bấm vào để mở Dashboard động.",
    Component: SavedDashboards,
  },
  {
    id: "a5",
    path: "/admin/danh-sach",
    kind: "main", // main = trang chính | state = tình huống / hộp thoại
    nav: "all",
    title: "Danh sách Dashboard",
    plain: false, // true = không có sidebar (màn hình bắt đầu)
    rel: false, // true = có lớp phủ hộp thoại
    caption: "A5 · Danh sách Dashboard",
    description: "Của cả nhóm. Chủ sở hữu · chỉnh sửa lần cuối · bộ lọc đã lưu · mở, đổi tên, tạo bản sao.",
    Component: DashboardList,
  },
  {
    id: "a5b",
    path: "/admin/tinh-huong/a5b",
    kind: "state", // main = trang chính | state = tình huống / hộp thoại
    nav: "all",
    title: "Danh sách Dashboard",
    plain: false, // true = không có sidebar (màn hình bắt đầu)
    rel: true, // true = có lớp phủ hộp thoại
    caption: "A5b · Đổi tên và Tạo bản sao",
    description: "Hai hộp thoại.",
    Component: RenameCopyModals,
  },
]
