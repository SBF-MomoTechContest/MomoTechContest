import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import logo from '../../assets/sbf/logo.png'
import { USE_MOCK } from '../../config/env.js'
import { DEMO_ACCOUNTS } from '../../mocks/authMock.js'
import { login } from '../../services/authService.js'

// Chuyển từ SBF_Landing_Login_Lowfi.html (mục L3 — Đăng nhập admin), có form chạy thật.
// Cổng riêng, không hiện trên giao diện người dùng. Đăng nhập bằng SSO công ty: làm sau.
const inputStyle = { border: 0, outline: 0, flex: 1, font: 'inherit', background: 'transparent', minWidth: 0 }

export default function LoginAdmin() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function onSubmit(e) {
    e.preventDefault()
    if (!email.trim() || !password) {
      setError('Bạn nhập email công ty và mật khẩu giúp SBF nhé.')
      return
    }
    setError('')
    setLoading(true)
    try {
      await login({ role: 'admin', identifier: email.trim(), password })
      const next = params.get('next')
      navigate(next && next.startsWith('/admin') ? next : '/admin', { replace: true })
    } catch (err) {
      setError(
        err?.code === 'INVALID' || err?.response?.status === 401
          ? 'Email hoặc mật khẩu chưa đúng. Bạn kiểm tra lại giúp SBF nhé.'
          : 'SBF chưa đăng nhập được. Bạn thử lại sau ít phút nhé.',
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="sbf-landing nodsg">
      <div className="frame">
        <div className="adm">
          <img className="wm" src={logo} alt="" />
          <div className="box">
            <div className="rs" style={{ gap: 10 }}>
              <span className="brand" style={{ fontSize: 34 }}>
                SBF<i>.</i>
              </span>
              <span className="chip k">Quản trị</span>
            </div>
            <h2 style={{ fontSize: 34, marginTop: 22 }}>Đăng nhập quản trị</h2>
            <p className="mut" style={{ marginTop: 6 }}>Dành cho đội ngũ phân tích của công ty.</p>
            <form className="fm" style={{ width: 'auto' }} onSubmit={onSubmit}>
              <label htmlFor="email">Email công ty</label>
              <div className="in e">
                <input
                  id="email"
                  type="email"
                  style={inputStyle}
                  placeholder="ten.ho@congty.vn"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="username"
                />
              </div>
              <label htmlFor="password">Mật khẩu</label>
              <div className="in">
                <input
                  id="password"
                  type={show ? 'text' : 'password'}
                  style={inputStyle}
                  placeholder="••••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                />
                <span className="sm mut" style={{ cursor: 'pointer' }} onClick={() => setShow((s) => !s)}>
                  {show ? 'Ẩn' : 'Hiện'}
                </span>
              </div>
              <div style={{ height: 22 }}></div>
              {error && (
                <p className="sm" style={{ color: 'var(--red2)', marginBottom: 12 }}>
                  <b>{error}</b>
                </p>
              )}
              <button type="submit" className="btn lg w" disabled={loading}>
                {loading ? 'Đang đăng nhập…' : 'Đăng nhập'}
              </button>
              <div className="div">hoặc</div>
              <a className="btn s lg w" href="#">Đăng nhập bằng SSO công ty</a>
              <p className="sm mut" style={{ marginTop: 18 }}>
                Tài khoản quản trị do quản trị hệ thống cấp. Nếu bạn quên mật khẩu, hãy liên hệ quản trị hệ thống của công ty.
              </p>
              {USE_MOCK && (
                <div className="note demo">
                  <b>Tài khoản demo</b> (chỉ để thử): {DEMO_ACCOUNTS.admin.display} · mật khẩu {DEMO_ACCOUNTS.admin.password}
                  <button
                    type="button"
                    className="linkbtn"
                    onClick={() => {
                      setEmail(DEMO_ACCOUNTS.admin.display)
                      setPassword(DEMO_ACCOUNTS.admin.password)
                      setError('')
                    }}
                  >
                    Điền giúp tôi
                  </button>
                </div>
              )}
              <div style={{ marginTop: 22 }}>
                <Link className="sm" to="/dang-nhap">← Về trang đăng nhập người dùng</Link>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  )
}
