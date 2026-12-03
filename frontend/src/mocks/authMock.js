// Dữ liệu giả cho đăng ký / đăng nhập (chỉ dùng khi VITE_USE_MOCK=true). KHÔNG dùng mật khẩu thật ở đây:
// tài khoản được lưu thẳng trong trình duyệt (localStorage) để thử luồng, không gửi đi đâu cả.
// Định dạng phản hồi phải GIỐNG dữ liệu BE sẽ trả về (xem authService.js).

const USERS_KEY = 'sbf_mock_users'

// Hai tài khoản demo có sẵn, hiện gợi ý trên trang đăng nhập.
export const DEMO_ACCOUNTS = {
  user: { identifier: '0912345678', display: '0912 345 678', password: 'demo1234', name: 'An' },
  admin: { identifier: 'admin@sbf.demo', display: 'admin@sbf.demo', password: 'admin1234', name: 'Admin A' },
}

const SEED = [
  { role: 'user', ...DEMO_ACCOUNTS.user, onboarded: true },
  { role: 'admin', ...DEMO_ACCOUNTS.admin, onboarded: true },
]

function readStored() {
  try {
    return JSON.parse(localStorage.getItem(USERS_KEY)) || []
  } catch {
    return []
  }
}

// Bản ghi đã lưu (đã sửa, ví dụ cờ onboarded) đè lên bản có sẵn
function allUsers() {
  const stored = readStored()
  const same = (a, b) => a.role === b.role && a.identifier === b.identifier
  return [...SEED.filter((s) => !stored.some((u) => same(u, s))), ...stored]
}

function save(user) {
  const stored = readStored().filter((u) => !(u.role === user.role && u.identifier === user.identifier))
  localStorage.setItem(USERS_KEY, JSON.stringify([...stored, user]))
}

/** Chuẩn hoá định danh: số điện thoại -> 0xxxxxxxxx; email -> chữ thường. */
export function normalizeIdentifier(role, value = '') {
  const v = String(value).trim()
  if (role === 'admin') return v.toLowerCase()
  const digits = v.replace(/[^\d+]/g, '')
  return digits.startsWith('+84') ? `0${digits.slice(3)}` : digits.startsWith('84') && digits.length === 11 ? `0${digits.slice(2)}` : digits
}

const fail = (code) => Object.assign(new Error(code), { code })

export function mockLoginResponse({ role, identifier, password }) {
  const id = normalizeIdentifier(role, identifier)
  const user = allUsers().find((u) => u.role === role && u.identifier === id)
  if (!user || user.password !== password) throw fail('INVALID')
  return { token: `mock-${Date.now()}`, role, name: user.name, identifier: id, onboarded: !!user.onboarded }
}

export function mockRegisterResponse({ name, phone, password }) {
  const id = normalizeIdentifier('user', phone)
  if (allUsers().some((u) => u.role === 'user' && u.identifier === id)) throw fail('PHONE_TAKEN')
  save({ role: 'user', identifier: id, password, name: name.trim(), onboarded: false })
  return mockLoginResponse({ role: 'user', identifier: id, password })
}

export function mockMarkOnboarded(role, identifier) {
  const user = allUsers().find((u) => u.role === role && u.identifier === identifier)
  if (user) save({ ...user, onboarded: true })
}

/** Xoá toàn bộ tài khoản đã đăng ký thử (giữ hai tài khoản demo). */
export function mockResetUsers() {
  localStorage.removeItem(USERS_KEY)
}
