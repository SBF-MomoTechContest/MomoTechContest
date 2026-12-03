import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import useUserData from '../../hooks/useUserData.js'
import { COHORT_CHIP } from '../../mocks/dashboardMock.js'

// Lưu dashboard: đặt tên, mô tả, lưu kèm bộ lọc, chia sẻ với nhóm. (BE hiện chỉ lưu định nghĩa; tên/mô tả/chia sẻ chưa có trong BE.)
export default function SaveDashboardModal() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const id = params.get('d')
  const [dashboards, setDashboards] = useUserData('dashboards')
  const def = dashboards.find((d) => d.id === id)
  const [form, setForm] = useState({ name: def?.name || '', description: def?.description || '', keep: def?.keep_filters ?? true, shared: def?.shared ?? false })
  const [error, setError] = useState('')
  const back = () => navigate(`/admin/tao-dashboard/ket-qua?d=${id}`)

  function save(e) {
    e.preventDefault()
    if (!form.name.trim()) return setError('Bạn đặt tên cho dashboard để dễ tìm lại nhé.')
    setDashboards((list) => list.map((d) => (d.id === id ? { ...d, name: form.name.trim(), description: form.description.trim(), keep_filters: form.keep, shared: form.shared, saved: true, updated_at: new Date().toISOString() } : d)))
    navigate('/admin/da-luu')
  }

  const p = def?.plan
  const toggle = (key) => (
    <button type="button" role="switch" aria-checked={form[key]} className={`tg${form[key] ? '' : ' off'}`} onClick={() => setForm({ ...form, [key]: !form[key] })}></button>
  )

  return (
    <div className="ov" onClick={(e) => e.target === e.currentTarget && back()}>
      <form className="modal col" style={{ gap: '14px' }} onSubmit={save} noValidate>
        <div className="r">
          <h3>Lưu dashboard</h3>
          <button type="button" className="linkbtn" aria-label="Đóng" onClick={back}>✕</button>
        </div>
        <div>
          <label className="l" htmlFor="dn">Tên dashboard</label>
          <div className="in e"><input id="dn" value={form.name} maxLength={80} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
        </div>
        <div>
          <label className="l" htmlFor="dd">Mô tả (tuỳ chọn)</label>
          <div className="in"><input id="dd" placeholder="Thêm mô tả ngắn…" value={form.description} maxLength={160} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
        </div>
        <div className="r">
          <div>
            Lưu cả bộ lọc hiện tại
            <p className="sm mut">{p ? `${p.period_days} ngày · ${COHORT_CHIP[p.cohort].toLowerCase()}` : ''}</p>
          </div>
          {toggle('keep')}
        </div>
        <div className="r">
          <div>
            Chia sẻ với nhóm
            <p className="sm mut">Mọi người trong nhóm có thể xem và tạo bản sao dashboard này.</p>
          </div>
          {toggle('shared')}
        </div>
        {error && <p className="sm" style={{ color: 'var(--red2)' }}><b>{error}</b></p>}
        <div className="rs" style={{ justifyContent: 'flex-end' }}>
          <button type="button" className="btn s" onClick={back}>Huỷ</button>
          <button type="submit" className="btn">Lưu</button>
        </div>
      </form>
    </div>
  )
}
