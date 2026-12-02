import { Navigate, useLocation } from 'react-router-dom'
import { REQUIRE_LOGIN } from '../config/env.js'
import { getSession } from '../services/authService.js'

// Phân luồng: chỉ cho vào /user/* khi role = "user", và /admin/* khi role = "admin".
// Chưa đăng nhập -> về trang đăng nhập (kèm đường dẫn muốn vào). Sai vai trò -> về trang chủ của vai trò đó.
export default function RequireRole({ role, children }) {
  const location = useLocation()
  if (!REQUIRE_LOGIN) return children

  const session = getSession()
  if (!session) {
    const next = encodeURIComponent(location.pathname + location.search)
    const loginPath = role === 'admin' ? '/admin/dang-nhap' : '/dang-nhap'
    return <Navigate to={`${loginPath}?next=${next}`} replace />
  }
  if (session.role !== role) {
    return <Navigate to={session.role === 'admin' ? '/admin' : '/user'} replace />
  }
  return children
}
