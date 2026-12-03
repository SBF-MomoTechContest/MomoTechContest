import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Steps from '../../components/Steps.jsx'
import useUserData from '../../hooks/useUserData.js'
import { ADMIN_STEPS, CATALOG, COHORTS, COHORT_CHIP, PERIODS, compileSql, computeSnapshot } from '../../mocks/dashboardMock.js'
import { buildSnapshot } from '../../services/dashboardService.js'
import { getSession } from '../../services/authService.js'

// Tạo dashboard — bước 2: xác nhận cách SBF hiểu câu hỏi. Các phần gạch chân là ô chọn, sửa được ngay trong câu.
const TOKEN = { border: 0, borderBottom: '2px dotted var(--red)', background: 'transparent', font: 'inherit', fontWeight: 500, color: 'inherit', cursor: 'pointer', padding: '0 2px' }

export default function CreateConfirm() {
  const navigate = useNavigate()
  const [draft] = useUserData('draft')
  const [, setDashboards] = useUserData('dashboards')
  const [plan, setPlan] = useState(draft?.plan || null)
  const [threshold, setThreshold] = useState(draft?.threshold || 60)
  const [showSql, setShowSql] = useState(false)
  const [showChecks, setShowChecks] = useState(false)
  const [busy, setBusy] = useState(false)

  const snap = useMemo(() => (plan ? computeSnapshot(plan) : null), [plan])

  if (!plan) {
    return (
      <div className="card col" style={{ maxWidth: 620 }}>
        <h3>Chưa có câu hỏi để xác nhận</h3>
        <p className="mut">Bạn đặt một câu hỏi trước, SBF sẽ nói lại cách hiểu để bạn kiểm tra.</p>
        <button type="button" className="btn" style={{ alignSelf: 'flex-start' }} onClick={() => navigate('/admin/tao-dashboard')}>Đặt câu hỏi</button>
      </div>
    )
  }

  const set = (patch) => setPlan((p) => {
    const next = { ...p, ...patch }
    if (patch.metric) next.blocks = CATALOG[patch.metric].blocks.slice(0, 3)
    return next
  })
  const ready = snap.status === 'ready'
  const checks = [
    [true, 'Chỉ đọc dữ liệu, không thay đổi gì'],
    [snap.status !== 'unsupported_metric', snap.status === 'unsupported_metric' ? 'Chỉ số này chưa có số liệu để dựng dashboard' : 'Chỉ dùng bảng và chỉ số trong danh mục đã duyệt'],
    [snap.status !== 'suppressed', snap.status === 'suppressed' ? `Nhóm chỉ có ${snap.cohort_count} người, dưới mức tối thiểu ${snap.minimum_cohort}` : `Nhóm ${snap.cohort_count?.toLocaleString('vi-VN')} người, đủ lớn để hiển thị`],
    [true, 'Nằm trong giới hạn truy vấn'],
  ]

  async function build() {
    setBusy(true)
    const result = await buildSnapshot(plan)
    setBusy(false)
    if (result.status !== 'ready') return
    const session = getSession()
    const id = `d${Date.now()}`
    setDashboards((list) => [
      ...list,
      {
        id, owner_id: session.identifier, owner_name: session.name, saved: false, shared: false, keep_filters: true, description: '',
        name: `${CATALOG[plan.metric].title} · ${COHORT_CHIP[plan.cohort]}`, updated_at: new Date().toISOString(), plan, threshold,
      },
    ])
    navigate(`/admin/tao-dashboard/ket-qua?d=${id}`)
  }

  return (
    <>
      <div>
        <h2>Xác nhận câu hỏi</h2>
        <p className="sm mut">Bấm vào phần gạch chân nếu bạn muốn chỉnh lại.</p>
      </div>
      <Steps current={2} labels={ADMIN_STEPS} />
      <div className="card col" style={{ gap: '14px', maxWidth: '1000px' }}>
        <span className="eb">Bạn hỏi</span>
        <p className="mut">"{plan.question}"</p>
        <div className="hr" style={{ height: '1px', background: 'var(--deco)' }}></div>
        <p style={{ fontSize: '20px', lineHeight: '1.8' }}>
          Xem{' '}
          <select aria-label="Chỉ số" style={TOKEN} value={plan.metric} onChange={(e) => set({ metric: e.target.value })}>
            {Object.entries(CATALOG).map(([k, m]) => <option key={k} value={k}>{m.label}{m.available ? '' : ' (chưa có số liệu)'}</option>)}
          </select>{' '}
          của nhóm{' '}
          <select aria-label="Nhóm người dùng" style={TOKEN} value={plan.cohort} onChange={(e) => set({ cohort: e.target.value })}>
            {Object.entries(COHORTS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
          , trong{' '}
          <select aria-label="Khoảng thời gian" style={TOKEN} value={plan.period_days} onChange={(e) => set({ period_days: Number(e.target.value) })}>
            {[...new Set([...PERIODS, plan.period_days])].sort((a, b) => a - b).map((n) => <option key={n} value={n}>{n} ngày gần nhất</option>)}
          </select>
          {plan.metric === 'recovery_days' && (
            <>
              , và tỷ lệ người mất{' '}
              <select aria-label="Mốc so sánh" style={TOKEN} value={threshold} onChange={(e) => setThreshold(Number(e.target.value))}>
                <option value={30}>trên 30 ngày</option>
                <option value={60}>trên 60 ngày</option>
              </select>
            </>
          )}
          .
        </p>
        <p className="sm mut">Trong câu hỏi này, “khoản chi lớn” là khoản từ 3.000.000 ₫ trở lên, và “phục hồi” nghĩa là thu–chi đã trở lại nhịp quen thuộc.</p>
      </div>
      <div className="rs" style={{ maxWidth: '1000px' }}>
        {checks.slice(0, 3).map(([ok, text], i) => (
          <span className="stat" key={i} style={ok ? undefined : { color: 'var(--red2)' }}>
            <b style={ok ? undefined : { color: 'var(--red2)' }}>{ok ? '✓' : '!'}</b> {text}
          </span>
        ))}
        <button type="button" className="linkbtn" onClick={() => setShowChecks((s) => !s)}>Chi tiết {showChecks ? '▴' : '▾'}</button>
      </div>
      {showChecks && (
        <div className="card f col" style={{ maxWidth: '1000px', gap: 6 }}>
          {checks.map(([ok, text], i) => <p key={i} className="sm">{ok ? '✓' : '!'} {text}</p>)}
          <p className="sm mut">SBF chỉ ghép câu lệnh từ mẫu đã duyệt. Không bao giờ chạy câu lệnh do câu hỏi tạo ra.</p>
        </div>
      )}
      <div className="col" style={{ maxWidth: '1000px' }}>
        <button type="button" className="linkbtn" style={{ alignSelf: 'flex-start' }} onClick={() => setShowSql((s) => !s)}>Xem câu lệnh SQL (chỉ đọc) {showSql ? '▴' : '▾'}</button>
        {showSql && <div className="code">{compileSql(plan)}</div>}
      </div>
      <div className="rs">
        <button type="button" className="btn" disabled={!ready || busy} onClick={build}>{busy ? 'Đang dựng…' : 'Dựng dashboard ›'}</button>
        <button type="button" className="btn t" onClick={() => navigate('/admin/tao-dashboard')}>‹ Sửa câu hỏi</button>
      </div>
      {!ready && <p className="sm" style={{ color: 'var(--red2)' }}><b>{snap.status === 'suppressed' ? 'Nhóm này chưa đủ lớn để hiển thị. Bạn chọn nhóm khác hoặc mở rộng thời gian nhé.' : 'Chỉ số này chưa có số liệu. Bạn chọn chỉ số khác nhé.'}</b></p>}
    </>
  )
}
