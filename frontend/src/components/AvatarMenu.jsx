import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { getSession, logout } from '../services/authService.js'

function initials(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return '?'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[parts.length - 2][0] + parts[parts.length - 1][0]).toUpperCase()
}

// Bấm vào avatar -> menu nhỏ: Cài đặt (chỉ user) và Đăng xuất.
// Đăng xuất: user về trang giới thiệu, admin về cổng đăng nhập admin.
export default function AvatarMenu({ app, fallback }) {
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  const session = getSession()
  const name = session?.name || (app === 'admin' ? 'Quản trị viên' : 'Bạn')

  useEffect(() => {
    if (!open) return
    const onDown = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false)
    const onKey = (e) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  function onLogout() {
    logout()
    setOpen(false)
    navigate(app === 'admin' ? '/admin/dang-nhap' : '/', { replace: true })
  }

  return (
    <span className="avwrap" ref={ref}>
      <button
        type="button"
        className="av"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Tài khoản của ${name}`}
        onClick={() => setOpen((o) => !o)}
      >
        {session?.name ? initials(session.name) : fallback}
      </button>
      {open && (
        <div className="avmenu" role="menu">
          <div className="avhead">
            <b>{name}</b>
            <span>{app === 'admin' ? 'Quản trị viên' : 'Người dùng SBF'}</span>
          </div>
          {app === 'user' && (
            <Link className="it" role="menuitem" to="/user/cai-dat" onClick={() => setOpen(false)}>
              Cài đặt
            </Link>
          )}
          <button type="button" className="it out" role="menuitem" onClick={onLogout}>
            Đăng xuất
          </button>
        </div>
      )}
    </span>
  )
}
