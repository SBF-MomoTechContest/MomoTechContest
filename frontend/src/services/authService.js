import apiClient from './apiClient.js'
import { USE_MOCK } from '../config/env.js'
import { mockLoginResponse } from '../mocks/authMock.js'

// ====== Đăng nhập & phân luồng User / Admin ======
// BE chỉ cần thực hiện đúng hợp đồng bên dưới; FE tự lưu phiên và chuyển hướng theo "role".

const SESSION_KEY = 'sbf_session'
const ONBOARDED_KEY = 'sbf_onboarded'

/** Phiên đăng nhập hiện tại, hoặc null. Dạng: { token, role: 'user' | 'admin', name } */
export function getSession() {
  try {
    return JSON.parse(localStorage.getItem(SESSION_KEY))
  } catch {
    return null
  }
}

/**
 * Đăng nhập.
 * Endpoint: POST /api/auth/login
 * Input:    { role: "user" | "admin", identifier: string, password: string }
 *             identifier = số điện thoại (user) hoặc email công ty (admin)
 * Output:   { token: string, role: "user" | "admin", name: string }
 * Lỗi:      HTTP 401 khi sai thông tin hoặc sai vai trò
 * Ở chế độ MOCK (VITE_USE_MOCK=true): không kiểm tra mật khẩu, vai trò lấy theo cổng đăng nhập đang dùng.
 */
export async function login({ role, identifier, password }) {
  let session
  if (USE_MOCK) session = mockLoginResponse(role)
  else {
    const { data } = await apiClient.post('/auth/login', { role, identifier, password })
    session = data
  }
  localStorage.setItem(SESSION_KEY, JSON.stringify(session))
  return session
}

export function logout() {
  localStorage.removeItem(SESSION_KEY)
}

// Người mới -> vào luồng "Bắt đầu"; người cũ -> vào thẳng Tổng quan.
// Hiện lưu ở trình duyệt; khi có BE thì BE nên trả về cờ này trong phiên đăng nhập.
export const isOnboarded = () => localStorage.getItem(ONBOARDED_KEY) === '1'
export const markOnboarded = () => localStorage.setItem(ONBOARDED_KEY, '1')
