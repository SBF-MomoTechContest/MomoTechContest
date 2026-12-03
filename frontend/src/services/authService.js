import apiClient from './apiClient.js'
import { USE_MOCK } from '../config/env.js'
import { mockLoginResponse, mockMarkOnboarded, mockRegisterResponse } from '../mocks/authMock.js'

// ====== Đăng ký, đăng nhập & phân luồng User / Admin ======
// BE chỉ cần thực hiện đúng hợp đồng bên dưới; FE tự lưu phiên và chuyển hướng theo "role".
//
// Phản hồi đăng nhập / đăng ký (cùng một dạng):
//   { token: string, role: "user" | "admin", name: string, identifier: string, onboarded: boolean }
//   identifier = số điện thoại (user) hoặc email công ty (admin)
//   onboarded  = false -> FE đưa người dùng vào luồng "Bắt đầu"; true -> vào thẳng Tổng quan

const SESSION_KEY = 'sbf_session'

/** Phiên đăng nhập hiện tại, hoặc null. Dạng: { token, role, name, user_id } */
export function getSession() {
  try {
    return JSON.parse(localStorage.getItem(SESSION_KEY))
  } catch {
    return null
  }
}

function saveSession(session) {
  localStorage.setItem(SESSION_KEY, JSON.stringify(session))
  return session
}

/**
 * Đăng nhập.
 * Endpoint: POST /api/auth/login
 * Input:    { role: "user" | "admin", identifier: string, password: string }
 * Output:   xem phía trên
 * Lỗi:      HTTP 401 khi sai thông tin hoặc sai vai trò
 * Chế độ MOCK (VITE_USE_MOCK=true): kiểm tra với tài khoản lưu trong trình duyệt (2 tài khoản demo + tài khoản đã đăng ký thử).
 */
export async function login({ role, identifier, password }) {
  let session
  if (USE_MOCK) session = mockLoginResponse({ role, identifier, password })
  else {
    const { data } = await apiClient.post('/auth/login', { role, identifier, password })
    session = data
  }
  return saveSession(session)
}

/**
 * Đăng ký tài khoản người dùng (admin không tự đăng ký, do quản trị hệ thống cấp).
 * Endpoint: POST /api/auth/register
 * Input:    { name: string, phone: string, password: string }
 * Output:   như đăng nhập, với role = "user" và onboarded = false
 * Lỗi:      HTTP 409 khi số điện thoại đã có tài khoản
 */
export async function register({ name, phone, password }) {
  let session
  if (USE_MOCK) session = mockRegisterResponse({ name, phone, password })
  else {
    const { data } = await apiClient.post('/auth/register', { name, phone, password })
    session = data
  }
  return saveSession(session)
}

export function logout() {
  localStorage.removeItem(SESSION_KEY)
}

// Người mới -> vào luồng "Bắt đầu"; người cũ -> vào thẳng Tổng quan. Cờ này theo từng tài khoản.
export const isOnboarded = () => !!getSession()?.onboarded

export function markOnboarded() {
  const session = getSession()
  if (!session || session.onboarded) return
  saveSession({ ...session, onboarded: true })
  if (USE_MOCK) mockMarkOnboarded(session.role, session.identifier)
  // Khi có BE: gọi API để lưu cờ này (ví dụ PATCH /api/me { onboarded: true }).
}
