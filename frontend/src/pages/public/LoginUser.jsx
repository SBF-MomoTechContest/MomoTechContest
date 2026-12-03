import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import logo from '../../assets/sbf/logo.png'
import { USE_MOCK } from '../../config/env.js'
import { DEMO_ACCOUNTS } from '../../mocks/authMock.js'
import { login } from '../../services/authService.js'

// Chuyển từ SBF_Landing_Login_Lowfi.html (mục L2 — Đăng nhập người dùng), có form chạy thật.
// Đăng nhập xong: người mới vào luồng bắt đầu, người cũ vào Tổng quan. Đăng ký, quên mật khẩu: làm sau.
const inputStyle = { border: 0, outline: 0, flex: 1, font: 'inherit', background: 'transparent', minWidth: 0 }

export default function LoginUser() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [remember, setRemember] = useState(true)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function onSubmit(e) {
    e.preventDefault()
    if (!phone.trim() || !password) {
      setError('Bạn nhập số điện thoại và mật khẩu giúp SBF nhé.')
      return
    }
    setError('')
    setLoading(true)
    try {
      const session = await login({ role: 'user', identifier: phone.trim(), password })
      const next = params.get('next')
      const target = next && next.startsWith('/user') ? next : '/user'
      navigate(target, { replace: true })
      return session
    } catch (err) {
      setError(
        err?.code === 'INVALID' || err?.response?.status === 401
          ? 'Số điện thoại hoặc mật khẩu chưa đúng. Bạn kiểm tra lại giúp SBF nhé.'
          : 'SBF chưa đăng nhập được. Bạn thử lại sau ít phút nhé.',
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="sbf-landing nodsg">
      <div className="frame">
        <div className="lg">
          <div className="L">
            <div>
              <div className="rs" style={{ gap: 12 }}>
                <img src={logo} style={{ height: 54, background: '#F7F5F0', borderRadius: '50%', padding: 6 }} alt="" />
                <span className="brand" style={{ fontSize: 34 }}>
                  SBF<i style={{ color: '#F7F5F0' }}>.</i>
                </span>
              </div>
              <h2 style={{ marginTop: 56 }}>Chuyện tiền bạc, có bạn cùng lo.</h2>
              <p>Đăng nhập để tiếp tục cùng SBF. Chú mèo của bạn đang chờ đây.</p>
            </div>
            <img src={logo} alt="" />
          </div>
          <div className="R">
            <form className="fm" onSubmit={onSubmit}>
              <h2 style={{ fontSize: 36 }}>Chào mừng bạn trở lại</h2>
              <p className="mut" style={{ marginTop: 6 }}>Đăng nhập để xem kế hoạch của bạn.</p>
              <label htmlFor="phone">Số điện thoại</label>
              <div className="in e">
                <input
                  id="phone"
                  type="tel"
                  style={inputStyle}
                  placeholder="0912 345 678"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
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
              <div className="r" style={{ margin: '16px 0 22px' }}>
                <span className="chk" style={{ cursor: 'pointer' }} onClick={() => setRemember((r) => !r)}>
                  <i style={{ background: remember ? 'var(--navy)' : 'transparent' }}></i> Ghi nhớ tôi
                </span>
                <span className="sm mut">Tài khoản thử nghiệm do quản trị hệ thống cấp.</span>
              </div>
              {error && (
                <p className="sm" style={{ color: 'var(--red2)', marginBottom: 12 }}>
                  <b>{error}</b>
                </p>
              )}
              <button type="submit" className="btn lg w" disabled={loading}>
                {loading ? 'Đang đăng nhập…' : 'Đăng nhập'}
              </button>
              {USE_MOCK && <><div className="div">hoặc</div>
              <p className="sm" style={{ textAlign: 'center' }}>
                Chưa có tài khoản?{' '}
                <Link to="/dang-ky" style={{ textDecoration: 'underline', fontWeight: 500 }}>Đăng ký</Link>
              </p></>}
              <div className="note">SBF không bao giờ hỏi mật khẩu hay mã OTP ngân hàng của bạn.</div>
              {USE_MOCK && (
                <div className="note demo">
                  <b>Tài khoản demo</b> (chỉ để thử): {DEMO_ACCOUNTS.user.display} · mật khẩu {DEMO_ACCOUNTS.user.password}
                  <button
                    type="button"
                    className="linkbtn"
                    onClick={() => {
                      setPhone(DEMO_ACCOUNTS.user.display)
                      setPassword(DEMO_ACCOUNTS.user.password)
                      setError('')
                    }}
                  >
                    Điền giúp tôi
                  </button>
                </div>
              )}
              <div className="r" style={{ marginTop: 28 }}>
                <Link className="sm" to="/">← Về trang chủ</Link>
                <Link className="sm" to="/admin/dang-nhap" style={{ textDecoration: 'underline' }}>
                  Dành cho quản trị viên
                </Link>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  )
}
