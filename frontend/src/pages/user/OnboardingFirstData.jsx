import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import BrandMark from '../../components/BrandMark.jsx'
import Steps from '../../components/Steps.jsx'
import useUserData from '../../hooks/useUserData.js'
import { todayISO } from '../../utils/voice.js'

// Bắt đầu 4/4 — Trạng thái nhận dữ liệu + tạo mục tiêu (tuỳ chọn).
// Kết nối đang MÔ PHỎNG: sau vài giây "SBF nhận được 3 giao dịch mẫu". Nút "Giả lập" để thử các trạng thái.
// Khi nối BE: trạng thái lấy từ API kiểm tra nguồn dữ liệu (số giao dịch đã nhận, lần nhận gần nhất).
const WAIT_MS = 4000

export default function OnboardingFirstData() {
  const navigate = useNavigate()
  const [connection, setConnection] = useUserData('connection')
  const [, setGoals] = useUserData('goals')
  const [form, setForm] = useState({ name: '', target: '', saved: '', date: '' })
  const [error, setError] = useState('')

  // Đang chờ -> sau vài giây coi như đã nhận 3 giao dịch mẫu
  useEffect(() => {
    if (connection.status !== 'waiting') return undefined
    const left = Math.max(500, WAIT_MS - (Date.now() - (connection.startedAt || Date.now())))
    const t = setTimeout(() => setConnection({ ...connection, status: 'received', received: 3, apps: connection.apps.map((a) => ({ ...a, last: 'hôm nay' })) }), left)
    return () => clearTimeout(t)
  }, [connection, setConnection])

  const status = connection.status
  const card =
    status === 'received'
      ? { chip: 'Đã nhận', title: `SBF đã nhận ${connection.received || 3} giao dịch`, text: 'Lần nhận gần nhất: hôm nay. SBF đã sẵn sàng giúp bạn.' }
      : status === 'problem'
        ? { chip: 'Có vấn đề', title: 'SBF chưa nhận được dữ liệu', text: 'Bạn thử kiểm tra lại quyền đọc thông báo hoặc xem lại hướng dẫn nhé.' }
        : status === 'waiting'
          ? { chip: 'Đang chờ', title: 'Đã kết nối, đang chờ thông báo đầu tiên', text: 'Khi bạn có giao dịch mới, SBF sẽ tự cập nhật tại đây.' }
          : { chip: 'Chưa kết nối', title: 'Bạn chưa kết nối ứng dụng nào', text: 'Bạn có thể kết nối bất cứ lúc nào trong Cài đặt.' }

  function save(e) {
    e.preventDefault()
    const target = Number(form.target)
    const saved = Number(form.saved || 0)
    if (!form.name.trim() || !target || target <= 0) return setError('Bạn nhập tên và số tiền mục tiêu giúp SBF nhé.')
    if (saved > target) return setError('Số tiền đã để dành không thể lớn hơn số tiền mục tiêu. Bạn kiểm tra lại giúp SBF nhé.')
    if (!form.date || form.date < todayISO()) return setError('Bạn chọn ngày mong muốn từ hôm nay trở đi nhé.')
    setGoals([{ id: `g${Date.now()}`, name: form.name.trim(), target, saved, date: form.date, priority: true, paused: false }])
    navigate('/user')
  }

  return (
    <>
      <div className="ptop">
        <BrandMark />
        <span></span>
      </div>
      <div className="main">
        <Steps current={4} />
        <h2>{status === 'received' ? 'SBF đã nhận dữ liệu đầu tiên' : 'Đang chờ dữ liệu đầu tiên'}</h2>
        <div className="card" style={{ maxWidth: 560 }}>
          <span className={`chip${status === 'waiting' ? ' k' : ''}`}>{card.chip}</span>
          <h4 style={{ marginTop: '10px' }}>{card.title}</h4>
          <p className="sm mut">{card.text}</p>
          <div className="rs" style={{ marginTop: 12 }}>
            <span className="sm mut">Thử trạng thái (chỉ để demo):</span>
            <button type="button" className="linkbtn" onClick={() => setConnection({ ...connection, status: 'received', received: 3 })}>Đã nhận</button>
            <button type="button" className="linkbtn" onClick={() => setConnection({ ...connection, status: 'problem' })}>Có vấn đề</button>
            <button type="button" className="linkbtn" onClick={() => setConnection({ ...connection, status: 'waiting', startedAt: Date.now() })}>Đang chờ</button>
          </div>
        </div>
        <form className="card" onSubmit={save} noValidate>
          <div className="r">
            <div>
              <h3>Bạn muốn dành dụm cho điều gì?</h3>
            </div>
            <span className="chip">Tuỳ chọn</span>
          </div>
          <div className="g g2" style={{ marginTop: '16px' }}>
            <div>
              <label className="l" htmlFor="gname">Tên mục tiêu</label>
              <div className="in"><input id="gname" placeholder="Ví dụ: Học phí" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
            </div>
            <div>
              <label className="l" htmlFor="gtarget">Số tiền mục tiêu (₫)</label>
              <div className="in"><input id="gtarget" type="number" min="1" placeholder="12000000" value={form.target} onChange={(e) => setForm({ ...form, target: e.target.value })} /></div>
            </div>
            <div>
              <label className="l" htmlFor="gsaved">Bạn đã để dành (do bạn nhập)</label>
              <div className="in"><input id="gsaved" type="number" min="0" placeholder="7800000" value={form.saved} onChange={(e) => setForm({ ...form, saved: e.target.value })} /></div>
            </div>
            <div>
              <label className="l" htmlFor="gdate">Ngày mong muốn</label>
              <div className="in"><input id="gdate" type="date" min={todayISO()} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></div>
            </div>
          </div>
          {error && <p className="sm" style={{ color: 'var(--red2)', marginTop: 12 }}><b>{error}</b></p>}
          <div className="rs" style={{ marginTop: 18 }}>
            <button type="submit" className="btn">Lưu mục tiêu & vào Tổng quan</button>
            <button type="button" className="btn s" onClick={() => navigate('/user')}>Để sau, vào Tổng quan</button>
          </div>
        </form>
      </div>
    </>
  )
}
