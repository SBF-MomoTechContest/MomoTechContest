// Màn hình viết tay, bổ sung ngoài các màn hình sinh tự động từ wireframe (screens.js).
import TransactionConfirm from './TransactionConfirm.jsx'

export const userExtraScreens = [
  {
    id: 'confirm',
    path: '/user/lich-su/xac-nhan',
    kind: 'main',
    nav: 'hist',
    title: 'Lịch sử giao dịch › Xác nhận giao dịch',
    plain: false,
    rel: false,
    caption: 'Xác nhận giao dịch',
    description: 'Bước xác nhận khi SBF chưa chắc số tiền hoặc chiều giao dịch.',
    Component: TransactionConfirm,
  },
]
