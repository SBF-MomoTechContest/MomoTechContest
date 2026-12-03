import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import logo from '../../assets/sbf/logo.png'
import { normalizeIdentifier } from '../../mocks/authMock.js'
import { register } from '../../services/authService.js'
import { USE_MOCK } from '../../config/env.js'

// Đăng ký tài khoản người dùng. Chưa có bước xác minh (làm sau).
// Đăng ký xong: vào luồng "Bắt đầu" (kết nối, về bạn, mục tiêu).
const inputStyle = { border: 0, outline: 0, flex: 1, font: 'inherit', background: 'transparent', minWidth: 0 }

export default function Register() {
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [agree, setAgree] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  if (!USE_MOCK) {
    return <div className="sbf-landing nodsg"><div className="frame" style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 24 }}><div className="fm" style={{ maxWidth: 520 }}><h1 style={{ fontSize: 36 }}>Bản thi dùng tài khoản được cấp</h1><p className="mut" style={{ margin: '18px 0 25px' }}>Đăng ký tự phục vụ chưa được hỗ trợ. Hãy dùng tài khoản thử nghiệm do nhóm dự án cấp để xem ứng dụng.</p><Link className="btn" to="/dang-nhap">Đến trang đăng nhập</Link></div></div></div>
  }

  async function onSubmit(e) {
    e.preventDefault()
    const phoneId = normalizeIdentifier('user', phone)
    if (!name.trim()) return setError('Bạn cho SBF biết tên gọi của bạn nhé.')
    if (!/^0\d{9}$/.test(phoneId)) return setError('Số điện thoại gồm 10 chữ số, bắt đầu bằng số 0. Bạn kiểm tra lại giúp SBF nhé.')
    if (password.length < 8) return setError('Mật khẩu cần có ít nhất 8 ký tự để tài khoản của bạn an toàn hơn.')
    if (!agree) return setError('Bạn đồng ý với Điều khoản và Chính sách quyền riêng tư để tiếp tục nhé.')
    setError('')
    setLoading(true)
    try {
      await register({ name, phone: phoneId, password })
      navigate('/user/bat-dau/1', { replace: true })
    } catch (err) {
      setError(
        err?.code === 'PHONE_TAKEN' || err?.response?.status === 409
          ? 'Số điện thoại này đã có tài khoản. Bạn đăng nhập để tiếp tục nhé.'
          : 'SBF chưa tạo được tài khoản. Bạn thử lại sau ít phút nhé.',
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
              <p>Tạo tài khoản trong vài giây để SBF bắt đầu ngồi cạnh bạn.</p>
            </div>
            <img src={logo} alt="" />
          </div>
          <div className="R">
            <form className="fm" onSubmit={onSubmit} noValidate>
              <h2 style={{ fontSize: 36 }}>Tạo tài khoản SBF</h2>
              <p className="mut" style={{ marginTop: 6 }}>Chỉ mất một phút, bạn có thể bắt đầu ngay sau đó.</p>
              <label htmlFor="name">Tên gọi của bạn</label>
              <div className="in e">
                <input id="name" style={inputStyle} placeholder="Ví dụ: An" value={name} onChange={(e) => setName(e.target.value)} autoComplete="given-name" />
              </div>
              <label htmlFor="phone">Số điện thoại</label>
              <div className="in">
                <input id="phone" type="tel" style={inputStyle} placeholder="0912 345 678" value={phone} onChange={(e) => setPhone(e.target.value)} autoComplete="username" />
              </div>
              <label htmlFor="password">Mật khẩu</label>
              <div className="in">
                <input
                  id="password"
                  type={show ? 'text' : 'password'}
                  style={inputStyle}
                  placeholder="Ít nhất 8 ký tự"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="new-password"
                />
                <span className="sm mut" style={{ cursor: 'pointer' }} onClick={() => setShow((s) => !s)}>
                  {show ? 'Ẩn' : 'Hiện'}
                </span>
              </div>
              <div className="r" style={{ margin: '16px 0 22px', justifyContent: 'flex-start' }}>
                <span className="chk" style={{ cursor: 'pointer' }} onClick={() => setAgree((a) => !a)}>
                  <i style={{ background: agree ? 'var(--navy)' : 'transparent' }}></i>
                  Tôi đồng ý với Điều khoản sử dụng và Chính sách quyền riêng tư
                </span>
              </div>
              {error && (
                <p className="sm" style={{ color: 'var(--red2)', marginBottom: 12 }}>
                  <b>{error}</b>
                </p>
              )}
              <button type="submit" className="btn lg w" disabled={loading}>
                {loading ? 'Đang tạo tài khoản…' : 'Tạo tài khoản'}
              </button>
              <div className="div">hoặc</div>
              <p className="sm" style={{ textAlign: 'center' }}>
                Đã có tài khoản? <Link to="/dang-nhap" style={{ textDecoration: 'underline', fontWeight: 500 }}>Đăng nhập</Link>
              </p>
              <div className="note">SBF không bao giờ hỏi mật khẩu hay mã OTP ngân hàng của bạn. Mật khẩu ở đây chỉ dùng cho tài khoản SBF.</div>
              <div className="r" style={{ marginTop: 28 }}>
                <Link className="sm" to="/">← Về trang chủ</Link>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  )
}
