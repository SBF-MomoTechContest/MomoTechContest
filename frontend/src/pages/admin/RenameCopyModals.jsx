import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import useUserData from '../../hooks/useUserData.js'
import { getSession } from '../../services/authService.js'

// ?m=1&d=<id> = đổi tên; ?m=2&d=<id> = tạo bản sao. ?from=da-luu để quay về trang "Dashboard đã lưu".
export default function RenameCopyModals() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [dashboards, setDashboards] = useUserData('dashboards')
  const def = dashboards.find((d) => d.id === params.get('d'))
  const copy = params.get('m') === '2'
  const back = () => navigate(params.get('from') === 'da-luu' ? '/admin/da-luu' : '/admin/danh-sach')
  const [name, setName] = useState(copy ? `Bản sao của ${def?.name || ''}` : def?.name || '')
  const [keep, setKeep] = useState(true)
  const [error, setError] = useState('')

  if (!def) return null

  function submit(e) {
    e.preventDefault()
    if (!name.trim()) return setError('Bạn đặt tên cho dashboard để dễ tìm lại nhé.')
    const now = new Date().toISOString()
    if (copy) {
      const me = getSession()
      setDashboards((list) => [
        ...list,
        {
          ...def,
          id: `d${Date.now()}`,
          name: name.trim(),
          owner_id: me.identifier,
          owner_name: me.name,
          shared: false,
          saved: true,
          keep_filters: keep,
          updated_at: now,
          plan: keep ? def.plan : { ...def.plan, cohort: 'all', period_days: 90 },
        },
      ])
    } else {
      setDashboards((list) => list.map((d) => (d.id === def.id ? { ...d, name: name.trim(), updated_at: now } : d)))
    }
    back()
  }

  return (
    <div className="ov" onClick={(e) => e.target === e.currentTarget && back()}>
      <form className="modal col" onSubmit={submit} noValidate>
        <h3>{copy ? 'Tạo bản sao' : 'Đổi tên'}</h3>
        {copy && <p className="sm mut">Dashboard gốc của {def.owner_name}: {def.name}</p>}
        <div>
          <label className="l" htmlFor="rn">{copy ? 'Tên bản sao' : 'Tên mới'}</label>
          <div className="in e"><input id="rn" value={name} maxLength={80} onChange={(e) => setName(e.target.value)} /></div>
        </div>
        {copy && (
          <div className="r">
            <span>Giữ bộ lọc đã lưu</span>
            <button type="button" role="switch" aria-checked={keep} className={`tg${keep ? '' : ' off'}`} onClick={() => setKeep((k) => !k)}></button>
          </div>
        )}
        {error && <p className="sm" style={{ color: 'var(--red2)' }}><b>{error}</b></p>}
        <div className="rs" style={{ justifyContent: 'flex-end' }}>
          <button type="button" className="btn s" onClick={back}>Huỷ</button>
          <button type="submit" className="btn">{copy ? 'Tạo bản sao' : 'Lưu'}</button>
        </div>
      </form>
    </div>
  )
}
