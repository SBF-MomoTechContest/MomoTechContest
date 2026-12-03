import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import useUserData from '../../hooks/useUserData.js'
import { todayISO } from '../../utils/voice.js'

// Thêm / sửa mục tiêu (hộp thoại đè lên trang Kế hoạch). ?goal=<id> = sửa; ?date=YYYY-MM-DD = ngày gợi ý điền sẵn.
export default function PlanGoalModal() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [goals, setGoals] = useUserData('goals')
  const editing = goals.find((g) => g.id === params.get('goal'))
  const suggested = params.get('date')
  const [form, setForm] = useState({
    name: editing?.name ?? '',
    target: editing ? String(editing.target) : '',
    saved: editing ? String(editing.saved) : '',
    date: suggested || editing?.date || '',
    priority: editing ? editing.priority : goals.every((g) => g.paused) || goals.length === 0,
  })
  const [error, setError] = useState('')
  const close = () => navigate('/user/ke-hoach')

  function save(e) {
    e.preventDefault()
    const target = Number(form.target)
    const saved = Number(form.saved || 0)
    if (!form.name.trim() || !target || target <= 0) return setError('Bạn nhập tên và số tiền mục tiêu giúp SBF nhé.')
    if (saved < 0 || saved > target) return setError('Số tiền đã để dành không thể lớn hơn số tiền mục tiêu. Bạn kiểm tra lại giúp SBF nhé.')
    if (!form.date || (!editing && form.date < todayISO())) return setError('Bạn chọn ngày mong muốn từ hôm nay trở đi nhé.')
    const goal = { id: editing?.id || `g${Date.now()}`, name: form.name.trim(), target, saved, date: form.date, priority: form.priority, paused: editing?.paused && !form.priority ? true : false }
    setGoals((list) => {
      const rest = list.filter((g) => g.id !== goal.id).map((g) => (goal.priority ? { ...g, priority: false } : g))
      const next = editing ? list.map((g) => (g.id === goal.id ? goal : goal.priority ? { ...g, priority: false } : g)) : [...rest, goal]
      return next
    })
    close()
  }

  return (
    <div className="ov" onClick={(e) => e.target === e.currentTarget && close()}>
      <form className="modal col" style={{ gap: '14px' }} onSubmit={save} noValidate>
        <div className="r">
          <h3>{editing ? 'Sửa mục tiêu' : 'Một mục tiêu mới'}</h3>
          <button type="button" className="linkbtn" aria-label="Đóng" onClick={close}>✕</button>
        </div>
        <div>
          <label className="l" htmlFor="gn">Tên mục tiêu</label>
          <div className="in e"><input id="gn" placeholder="Ví dụ: Học phí" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
        </div>
        <div>
          <label className="l" htmlFor="gt">Số tiền mục tiêu (₫)</label>
          <div className="in"><input id="gt" type="number" min="1" placeholder="12000000" value={form.target} onChange={(e) => setForm({ ...form, target: e.target.value })} /></div>
        </div>
        <div>
          <label className="l" htmlFor="gs">Bạn đã để dành (₫)</label>
          <div className="in"><input id="gs" type="number" min="0" placeholder="7800000" value={form.saved} onChange={(e) => setForm({ ...form, saved: e.target.value })} /></div>
          <p className="sm mut" style={{ marginTop: '4px' }}>Đây là số tiền bạn tự nhập. SBF không chuyển hay giữ tiền thay bạn.</p>
        </div>
        <div>
          <label className="l" htmlFor="gd">Ngày mong muốn</label>
          <div className="in"><input id="gd" type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></div>
          {suggested && <p className="sm mut" style={{ marginTop: '4px' }}>SBF gợi ý ngày này để mục tiêu không bị tính là chậm.</p>}
        </div>
        <div className="r">
          <span>Đặt làm mục tiêu ưu tiên</span>
          <button type="button" role="switch" aria-checked={form.priority} className={`tg${form.priority ? '' : ' off'}`} onClick={() => setForm({ ...form, priority: !form.priority })}></button>
        </div>
        {error && <p className="sm" style={{ color: 'var(--red2)' }}><b>{error}</b></p>}
        <div className="rs" style={{ justifyContent: 'flex-end' }}>
          <button type="button" className="btn s" onClick={close}>Huỷ</button>
          <button type="submit" className="btn">Lưu mục tiêu</button>
        </div>
      </form>
    </div>
  )
}
