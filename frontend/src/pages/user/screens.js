// Danh sách màn hình USER: đường dẫn, mục điều hướng và component. Thêm màn hình mới = thêm một dòng ở đây.
import OnboardingIntro from './OnboardingIntro.jsx'
import OnboardingConnect from './OnboardingConnect.jsx'
import OnboardingProfile from './OnboardingProfile.jsx'
import OnboardingFirstData from './OnboardingFirstData.jsx'
import Overview from './Overview.jsx'
import OverviewStates from './OverviewStates.jsx'
import Plan from './Plan.jsx'
import PlanGoalModal from './PlanGoalModal.jsx'
import PlanSuggestions from './PlanSuggestions.jsx'
import History from './History.jsx'
import TransactionReport from './TransactionReport.jsx'
import TransactionReportStates from './TransactionReportStates.jsx'
import TryTransaction from './TryTransaction.jsx'
import TryMultiModal from './TryMultiModal.jsx'
import TryResult from './TryResult.jsx'
import TryStates from './TryStates.jsx'
import TryMulti from './TryMulti.jsx'
import Settings from './Settings.jsx'
import SettingsConfirmModals from './SettingsConfirmModals.jsx'

export const userScreens = [
  {
    id: "f0a",
    path: "/user/bat-dau/1",
    kind: "main", // main = trang chính | state = tình huống / hộp thoại
    nav: null,
    title: "Bắt đầu 1/4 — Giá trị & chọn thiết bị",
    plain: true, // true = không có sidebar (màn hình bắt đầu)
    rel: false, // true = có lớp phủ hộp thoại
    caption: "F0a · Bắt đầu 1/4 — Giá trị & chọn thiết bị",
    description: "Không sidebar.",
    Component: OnboardingIntro,
  },
  {
    id: "f0b",
    path: "/user/bat-dau/2",
    kind: "main", // main = trang chính | state = tình huống / hộp thoại
    nav: null,
    title: "Bắt đầu 2/4 — Hướng dẫn kết nối, quyền & phạm vi dữ liệu",
    plain: true, // true = không có sidebar (màn hình bắt đầu)
    rel: false, // true = có lớp phủ hộp thoại
    caption: "F0b · Bắt đầu 2/4 — Hướng dẫn kết nối, quyền & phạm vi dữ liệu",
    description: "Tab Android | iOS, QR \"tiếp tục trên điện thoại\".",
    Component: OnboardingConnect,
  },
  {
    id: "f0p",
    path: "/user/bat-dau/3",
    kind: "main", // main = trang chính | state = tình huống / hộp thoại
    nav: null,
    title: "Bắt đầu 3/4 — Về bạn (tuỳ chọn)",
    plain: true, // true = không có sidebar (màn hình bắt đầu)
    rel: false, // true = có lớp phủ hộp thoại
    caption: "F0c · Bắt đầu 3/4 — Về bạn (tuỳ chọn)",
    description: "Chỉ để chọn cách SBF diễn đạt. Có thể bỏ qua, sửa lại trong Cài đặt.",
    Component: OnboardingProfile,
  },
  {
    id: "f0c",
    path: "/user/bat-dau/4",
    kind: "main", // main = trang chính | state = tình huống / hộp thoại
    nav: null,
    title: "Bắt đầu 4/4 — Trạng thái nhận dữ liệu + tạo mục tiêu (tuỳ chọn)",
    plain: true, // true = không có sidebar (màn hình bắt đầu)
    rel: false, // true = có lớp phủ hộp thoại
    caption: "F0d · Bắt đầu 4/4 — Trạng thái nhận dữ liệu + tạo mục tiêu (tuỳ chọn)",
    description: "3 trạng thái nhận dữ liệu; mục tiêu có thể bỏ qua.",
    Component: OnboardingFirstData,
  },
  {
    id: "f1",
    path: "/user",
    kind: "main", // main = trang chính | state = tình huống / hộp thoại
    nav: "home",
    title: "Tổng quan",
    plain: false, // true = không có sidebar (màn hình bắt đầu)
    rel: false, // true = có lớp phủ hộp thoại
    caption: "F1 · Tổng quan",
    description: "Chỉ còn: thay đổi đáng chú ý · tiền dự kiến còn lại (có giải thích) · mục tiêu + câu tóm tắt · giao dịch gần đây.",
    Component: Overview,
  },
  {
    id: "f1b",
    path: "/user/tinh-huong/f1b",
    kind: "state", // main = trang chính | state = tình huống / hộp thoại
    nav: "home",
    title: "Tổng quan",
    plain: false, // true = không có sidebar (màn hình bắt đầu)
    rel: false, // true = có lớp phủ hộp thoại
    caption: "F1b · Tổng quan — các tình huống đặc biệt",
    description: "Cùng màn Tổng quan, nội dung đổi theo tình huống của người dùng. Mỗi thẻ ghi rõ tình huống.",
    Component: OverviewStates,
  },
  {
    id: "f2",
    path: "/user/ke-hoach",
    kind: "main", // main = trang chính | state = tình huống / hộp thoại
    nav: "plan",
    title: "Kế hoạch",
    plain: false, // true = không có sidebar (màn hình bắt đầu)
    rel: false, // true = có lớp phủ hộp thoại
    caption: "F2 · Kế hoạch",
    description: "Viết lại 3 ô thời gian · thêm nút \"Xem thêm gợi ý\".",
    Component: Plan,
  },
  {
    id: "f2b",
    path: "/user/tinh-huong/f2b",
    kind: "state", // main = trang chính | state = tình huống / hộp thoại
    nav: "plan",
    title: "Kế hoạch",
    plain: false, // true = không có sidebar (màn hình bắt đầu)
    rel: true, // true = có lớp phủ hộp thoại
    caption: "F2b · Kế hoạch — Thêm / sửa mục tiêu (modal)",
    description: "Không đổi.",
    Component: PlanGoalModal,
  },
  {
    id: "f2c",
    path: "/user/ke-hoach/goi-y",
    kind: "main", // main = trang chính | state = tình huống / hộp thoại
    nav: "plan",
    title: "Kế hoạch › Gợi ý điều chỉnh",
    plain: false, // true = không có sidebar (màn hình bắt đầu)
    rel: false, // true = có lớp phủ hộp thoại
    caption: "F2c · Gợi ý điều chỉnh (MỚI)",
    description: "Mở từ \"Xem thêm gợi ý\" ở Kế hoạch. Không nằm trên thanh điều hướng.",
    Component: PlanSuggestions,
  },
  {
    id: "f3",
    path: "/user/lich-su",
    kind: "main", // main = trang chính | state = tình huống / hộp thoại
    nav: "hist",
    title: "Lịch sử giao dịch",
    plain: false, // true = không có sidebar (màn hình bắt đầu)
    rel: false, // true = có lớp phủ hộp thoại
    caption: "F3 · Lịch sử giao dịch",
    description: "Bấm dòng → Báo cáo giao dịch; \"Cần xác nhận\" → bước xác nhận.",
    Component: History,
  },
  {
    id: "f4",
    path: "/user/lich-su/bao-cao",
    kind: "main", // main = trang chính | state = tình huống / hộp thoại
    nav: "hist",
    title: "Lịch sử giao dịch › Báo cáo khoản chi",
    plain: false, // true = không có sidebar (màn hình bắt đầu)
    rel: false, // true = có lớp phủ hộp thoại
    caption: "F4 · Báo cáo khoản chi",
    description: "Bản gộp: 4 thẻ bên trái, 1 thẻ bên phải. Số liệu giả lập, sẽ thay bằng đầu ra của model khi ráp.",
    Component: TransactionReport,
  },
  {
    id: "f4b",
    path: "/user/tinh-huong/f4b",
    kind: "state", // main = trang chính | state = tình huống / hộp thoại
    nav: "hist",
    title: "Lịch sử giao dịch › Báo cáo giao dịch",
    plain: false, // true = không có sidebar (màn hình bắt đầu)
    rel: false, // true = có lớp phủ hộp thoại
    caption: "F4b · Báo cáo giao dịch — 6 tình huống khác nhau",
    description: "Cùng một màn Báo cáo, nội dung đổi theo tình huống. Mỗi thẻ ghi: giao dịch nào, khi nào xuất hiện.",
    Component: TransactionReportStates,
  },
  {
    id: "f5a",
    path: "/user/thu-khoan",
    kind: "main", // main = trang chính | state = tình huống / hộp thoại
    nav: "try",
    title: "Thử khoản chi/thu",
    plain: false, // true = không có sidebar (màn hình bắt đầu)
    rel: false, // true = có lớp phủ hộp thoại
    caption: "F5a · Thử khoản chi/thu — nhập",
    description: "Chưa có kết quả.",
    Component: TryTransaction,
  },
  {
    id: "f5a2",
    path: "/user/tinh-huong/f5a2",
    kind: "state", // main = trang chính | state = tình huống / hộp thoại
    nav: "try",
    title: "Thử khoản chi/thu",
    plain: false, // true = không có sidebar (màn hình bắt đầu)
    rel: true, // true = có lớp phủ hộp thoại
    caption: "F5a2 · Pop-up khi bấm khoản thứ 2 hoặc 3",
    description: "Hộp thoại ngắn, một nút.",
    Component: TryMultiModal,
  },
  {
    id: "f5b",
    path: "/user/thu-khoan/ket-qua",
    kind: "main", // main = trang chính | state = tình huống / hộp thoại
    nav: "try",
    title: "Thử khoản chi/thu",
    plain: false, // true = không có sidebar (màn hình bắt đầu)
    rel: false, // true = có lớp phủ hộp thoại
    caption: "F5b · Thử khoản chi/thu — kết quả",
    description: "Hai kịch bản cạnh nhau · 4 câu: khác thói quen, thay đổi gì, chắc đến đâu, làm gì tiếp.",
    Component: TryResult,
  },
  {
    id: "f5c",
    path: "/user/tinh-huong/f5c",
    kind: "state", // main = trang chính | state = tình huống / hộp thoại
    nav: "try",
    title: "Thử khoản chi/thu",
    plain: false, // true = không có sidebar (màn hình bắt đầu)
    rel: false, // true = có lớp phủ hộp thoại
    caption: "F5c · Thử khoản chi/thu — các tình huống khác",
    description: "Mỗi thẻ ghi rõ: bạn thử gì, so với mục tiêu nào, kết quả nghĩa là gì.",
    Component: TryStates,
  },
  {
    id: "f5d",
    path: "/user/tinh-huong/f5d",
    kind: "state", // main = trang chính | state = tình huống / hộp thoại
    nav: "try",
    title: "Thử khoản chi/thu",
    plain: false, // true = không có sidebar (màn hình bắt đầu)
    rel: false, // true = có lớp phủ hộp thoại
    caption: "F5d · Thử nhiều khoản cùng lúc — hướng phát triển",
    description: "Chưa có trong prototype, dùng cho phần thuyết trình. Bấm khoản 2, 3 ở F5a sẽ hiện pop-up \"Sắp ra mắt\".",
    Component: TryMulti,
  },
  {
    id: "f6",
    path: "/user/cai-dat",
    kind: "main", // main = trang chính | state = tình huống / hộp thoại
    nav: "set",
    title: "Cài đặt",
    plain: false, // true = không có sidebar (màn hình bắt đầu)
    rel: false, // true = có lớp phủ hộp thoại
    caption: "F6 · Cài đặt",
    description: "Ứng dụng đã kết nối · quyền · thông báo · cách SBF nói chuyện · dữ liệu cá nhân, xếp dọc.",
    Component: Settings,
  },
  {
    id: "f6b",
    path: "/user/tinh-huong/f6b",
    kind: "state", // main = trang chính | state = tình huống / hộp thoại
    nav: "set",
    title: "Cài đặt",
    plain: false, // true = không có sidebar (màn hình bắt đầu)
    rel: true, // true = có lớp phủ hộp thoại
    caption: "F6b · Cài đặt — xác nhận ngắt kết nối / xoá dữ liệu",
    description: "Không đổi.",
    Component: SettingsConfirmModals,
  },
]
