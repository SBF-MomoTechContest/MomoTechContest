import { DEMO_ACCOUNTS } from '../mocks/authMock.js'
import { seedDashboards } from '../mocks/dashboardMock.js'
import { getSession } from './authService.js'

// ====== Dữ liệu của người dùng đang đăng nhập (hồ sơ, mục tiêu, cài đặt, kết nối) ======
// Hiện lưu trong trình duyệt theo TỪNG TÀI KHOẢN (localStorage), để thử giao diện chạy thật.
// Khi nối BE: thay phần đọc/ghi bên dưới bằng API, giữ nguyên hình dạng dữ liệu.
//   goals      ~ PUT/GET /v1/demo/users/{user_id}/goal   (BE hiện nhận 1 mục tiêu: name, target_amount, target_date, opening_progress)
//   profile    ~ chưa có trong BE; riêng "tone" khớp tham số tone=neutral|warm|concise của API báo cáo
//   settings, connection ~ chưa có trong BE

const DEMO_ID = DEMO_ACCOUNTS.user.identifier

function nextJune30() {
  const now = new Date()
  const y = new Date(now.getFullYear(), 5, 30) < now ? now.getFullYear() + 1 : now.getFullYear()
  return `${y}-06-30`
}

function defaults(key, session) {
  const demo = session?.identifier === DEMO_ID
  switch (key) {
    case 'goals':
      return demo
        ? [
            { id: 'g1', name: 'Học phí', target: 12000000, saved: 7800000, date: nextJune30(), priority: true, paused: false },
            { id: 'g2', name: 'Chuyến đi mới', target: 6000000, saved: 1200000, date: `${new Date().getFullYear()}-12-31`, priority: false, paused: false },
          ]
        : []
    case 'profile':
      return { nickname: session?.name || '', address: 'Mình – bạn', age: null, status: null, tone: 'warm', device: 'android' }
    case 'settings':
      return { notifyImpact: true, notifyConfirm: true, weekly: false }
    case 'connection':
      return demo
        ? { status: 'received', apps: [{ id: 'a1', name: 'Ứng dụng thanh toán 1', ok: true, last: '12/05 14:32' }, { id: 'a2', name: 'Ứng dụng thanh toán 2', ok: false, last: '05/05 18:10' }] }
        : { status: 'none', apps: [] }
    case 'txState':
      return { confirmed: {}, dismissedAlert: false }
    // Admin: danh sách dashboard (đã lưu hoặc mới dựng) và bản nháp đang xác nhận. Khoá lưu theo email admin.
    case 'dashboards':
      return seedDashboards(session?.identifier || 'admin')
    case 'draft':
      return null
    default:
      return null
  }
}

const storageKey = (key, session) => `sbf:${session?.identifier || 'guest'}:${key}`

export function readData(key) {
  const session = getSession()
  try {
    const raw = localStorage.getItem(storageKey(key, session))
    if (raw !== null) return JSON.parse(raw)
  } catch {
    /* dữ liệu hỏng: dùng mặc định */
  }
  return defaults(key, session)
}

export function writeData(key, value) {
  localStorage.setItem(storageKey(key, getSession()), JSON.stringify(value))
  window.dispatchEvent(new CustomEvent('sbf-data', { detail: key }))
}

/** Xoá dữ liệu của tài khoản đang đăng nhập (dùng cho "Xoá toàn bộ dữ liệu"). */
export function clearUserData() {
  const prefix = storageKey('', getSession())
  Object.keys(localStorage)
    .filter((k) => k.startsWith(prefix))
    .forEach((k) => localStorage.removeItem(k))
  window.dispatchEvent(new CustomEvent('sbf-data', { detail: '*' }))
}

/** "Xoá toàn bộ dữ liệu của tôi": ghi giá trị RỖNG cho mọi mục (khác clearUserData: khôi phục mặc định/demo). */
export function eraseAllData() {
  const session = getSession()
  const profile = defaults('profile', session)
  writeData('goals', [])
  writeData('profile', { ...profile, address: 'Mình – bạn', age: null, status: null, tone: 'warm' })
  writeData('settings', defaults('settings', session))
  writeData('connection', { status: 'none', apps: [] })
  writeData('txState', { confirmed: {}, dismissedAlert: false, extra: [] })
}

/** Gom dữ liệu của người dùng để xem hoặc xuất (không gồm mật khẩu). */
export function exportUserData() {
  const session = getSession()
  return {
    account: { name: session?.name, identifier: session?.identifier },
    profile: readData('profile'),
    goals: readData('goals'),
    settings: readData('settings'),
    connection: readData('connection'),
    transactions: readData('txState'),
  }
}
