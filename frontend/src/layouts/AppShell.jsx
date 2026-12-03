import { useEffect, useRef } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { APPS } from '../config/apps.js'
import { MODAL_PARENT } from '../config/modals.js'
import useScreenLinks from '../hooks/useScreenLinks.js'
import { markOnboarded } from '../services/authService.js'
import { LIVE_COMPONENTS } from '../live/routes.js'
import AvatarMenu from '../components/AvatarMenu.jsx'
import logo from '../assets/sbf/logo.png'

// Khung chung cho mọi màn hình: thanh bên + thanh trên + nội dung.
// Class CSS (frame, side, nav, top, main...) lấy từ wireframe đã duyệt, nằm trong src/styles/sbf-*.css.
export default function AppShell({ app, screen }) {
  const cfg = APPS[app]
  const Live = LIVE_COMPONENTS[`${app}:${screen.id}`]
  const Component = Live || screen.Component
  const [params] = useSearchParams()

  // Hộp thoại: hiện đè lên trang gốc (xem src/config/modals.js)
  const parentId = MODAL_PARENT[`${app}:${screen.id}`]
  const Parent = parentId ? cfg.screens.find((s) => s.id === parentId)?.Component : null
  const which = params.get('m') // trang có 2 hộp thoại: ?m=1 hoặc ?m=2

  // Trang chính ẩn các ghi chú thiết kế (.dsg); bảng "tình huống" (trang dev) hiện đủ để đối chiếu.
  const showNotes = screen.kind === 'state' && !Parent
  const scopeClass = [
    cfg.scope,
    showNotes ? '' : 'nodsg',
    Parent ? 'modal-over' : '',
    Parent && which ? `m-${which}` : '',
  ]
    .filter(Boolean)
    .join(' ')

  const rootRef = useRef(null)
  // Vào được Tổng quan = đã qua luồng "Bắt đầu"; lần đăng nhập sau sẽ vào thẳng Tổng quan.
  useEffect(() => {
    if (app === 'user' && screen.id === 'f1') markOnboarded()
  }, [app, screen.id])
  // Nối các nút/dòng sang trang khác theo bảng src/config/links.js
  const linkHandlers = useScreenLinks(rootRef, app, screen.id)

  // Màn hình bắt đầu (onboarding): không có thanh bên.
  if (screen.plain) {
    return (
      <div className={scopeClass} ref={rootRef} {...linkHandlers}>
        <div className="frame plain">
          <div data-live={Live ? '' : undefined}><Component /></div>
        </div>
      </div>
    )
  }

  return (
    <div className={scopeClass} ref={rootRef} {...linkHandlers}>
      <div className="frame">
        <aside className="side">
          <div className="brand">
            <div className="brandrow">
              <img src={logo} alt="SBF" />
              <span>SBF.</span>
            </div>
            {cfg.brandSmall && <small>{cfg.brandSmall}</small>}
          </div>
          <div className="tag">{cfg.tagline}</div>
          <nav className="nav">
            {cfg.nav.map((item) => (
              <Link key={item.key} to={item.to} className={item.key === screen.nav ? 'on' : ''}>
                {item.label}
              </Link>
            ))}
          </nav>
        </aside>
        <div className="wk">
          <header className="top">
            <span>{screen.title}</span>
            <span style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
              <span>{cfg.topRight}</span>
              <AvatarMenu app={app} fallback={cfg.avatar} />
            </span>
          </header>
          <main className="main">
            {Parent && <Parent />}
            <div data-live={Live ? '' : undefined}><Component /></div>
            {cfg.footer && <p className="foot">{cfg.footer}</p>}
          </main>
        </div>
      </div>
    </div>
  )
}
