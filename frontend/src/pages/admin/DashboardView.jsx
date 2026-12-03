import { useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import useUserData from '../../hooks/useUserData.js'
import { BLOCK_LABEL, CATALOG, COHORTS, COHORT_CHIP, PERIODS, computeSnapshot } from '../../mocks/dashboardMock.js'

// Dashboard động: đổi chỉ số/nhóm/thời gian/mốc so sánh, đổi kiểu biểu đồ (Cột, Đường, Bảng), thêm khối, lưu.
// Số liệu là mô phỏng (mocks/dashboardMock.js), cùng hình dạng với số liệu tổng hợp BE sẽ trả.
const SEL = { width: '100%' }
const fmt = (n) => n.toLocaleString('vi-VN')

function Info({ children }) {
  return (
    <span className="info">
      <span className="iq">i</span>
      <span className="tip">{children}</span>
    </span>
  )
}

export default function DashboardView() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [dashboards, setDashboards] = useUserData('dashboards')
  const def = dashboards.find((d) => d.id === params.get('d'))
  const [plan, setPlan] = useState(def?.plan || null)
  const [threshold, setThreshold] = useState(def?.threshold || 60)
  const [showThreshold, setShowThreshold] = useState(true)
  const [chart, setChart] = useState('bar')
  const snap = useMemo(() => (plan ? computeSnapshot(plan) : null), [plan])

  if (!def || !plan) {
    return (
      <div className="card col" style={{ maxWidth: 620 }}>
        <h3>Không tìm thấy dashboard này</h3>
        <p className="mut">Dashboard có thể đã bị xoá hoặc đường dẫn chưa đúng. Bạn mở lại từ danh sách nhé.</p>
        <button type="button" className="btn" style={{ alignSelf: 'flex-start' }} onClick={() => navigate('/admin/danh-sach')}>Về danh sách</button>
      </div>
    )
  }

  const meta = CATALOG[plan.metric]
  const recovery = plan.metric === 'recovery_days'
  const set = (patch) => setPlan((p) => {
    const next = { ...p, ...patch }
    if (patch.metric) next.blocks = CATALOG[patch.metric].blocks.slice(0, 3)
    return next
  })
  const missing = meta.blocks.filter((b) => !plan.blocks.includes(b))
  const addBlock = () => missing.length && plan.blocks.length < 4 && set({ blocks: [...plan.blocks, missing[0]] })
  const removeBlock = (b) => plan.blocks.length > 1 && set({ blocks: plan.blocks.filter((x) => x !== b) })
  const save = () => {
    setDashboards((list) => list.map((d) => (d.id === def.id ? { ...d, plan, threshold } : d)))
    navigate(`/admin/tinh-huong/a3b?d=${def.id}`)
  }

  const ready = snap.status === 'ready'
  const over = ready
    ? snap.buckets.filter((b, i) => (recovery ? (threshold === 30 ? i >= 1 : i >= 2) : i >= 2)).reduce((s, b) => s + b.count, 0)
    : 0
  const overShare = ready ? Math.round((over / snap.cohort_count) * 100) : 0
  const isOver = (i) => (recovery ? (threshold === 30 ? i >= 1 : i >= 2) : i >= 2)
  const maxShare = ready ? Math.max(...snap.buckets.map((b) => b.share)) : 1

  const distribution = ready && (
    <div className="card" key="distribution">
      <div className="r">
        <h3>Số người theo {meta.label}</h3>
        <div className="seg" style={{ width: '220px' }}>
          {[['bar', 'Cột'], ['line', 'Đường'], ['table', 'Bảng']].map(([id, label]) => (
            <button key={id} type="button" className={chart === id ? 'on' : ''} onClick={() => setChart(id)}>{label}</button>
          ))}
        </div>
      </div>
      <div className="lg" style={{ margin: '6px 0 8px' }}>
        <span><i style={{ background: 'var(--navy)' }}></i>{recovery ? `Phục hồi trong ${threshold} ngày` : 'Mức thấp và vừa'}</span>
        <span><i style={{ background: 'var(--red)' }}></i>{recovery ? `Mất trên ${threshold} ngày` : 'Mức cao'}</span>
      </div>
      {chart === 'bar' && (
        <>
          <p className="ax">% số người</p>
          <div className="hist">
            {snap.buckets.map((b, i) => (
              <div className={`b${isOver(i) ? ' m' : ''}`} key={b.key}>
                <span>{Math.round(b.share * 100)}%</span>
                <i style={{ height: `${Math.round((b.share / maxShare) * 190)}px` }}></i>
              </div>
            ))}
          </div>
          <div className="hl">{snap.buckets.map((b) => <span key={b.key}>{b.label}</span>)}</div>
          <p className="ax" style={{ textAlign: 'center', marginTop: '4px' }}>{recovery ? 'Số ngày để phục hồi' : 'Mức bất thường'}</p>
        </>
      )}
      {chart === 'line' && (
        <svg viewBox="0 0 600 220" style={{ width: '100%', marginTop: 8 }} role="img" aria-label="Biểu đường">
          <line x1="40" y1="190" x2="580" y2="190" stroke="var(--navy)" strokeWidth="2" />
          <polyline
            fill="none"
            stroke="var(--navy)"
            strokeWidth="3"
            points={snap.buckets.map((b, i) => `${100 + i * 200},${190 - (b.share / maxShare) * 150}`).join(' ')}
          />
          {snap.buckets.map((b, i) => (
            <g key={b.key}>
              <circle cx={100 + i * 200} cy={190 - (b.share / maxShare) * 150} r="6" fill={isOver(i) ? 'var(--red)' : 'var(--navy)'} />
              <text x={100 + i * 200} y={190 - (b.share / maxShare) * 150 - 14} textAnchor="middle" fontSize="14" fill="currentColor">{Math.round(b.share * 100)}%</text>
              <text x={100 + i * 200} y="212" textAnchor="middle" fontSize="13" fill="currentColor">{b.label}</text>
            </g>
          ))}
        </svg>
      )}
      {chart === 'table' && (
        <table className="tbl" style={{ marginTop: 8 }}>
          <thead><tr><th>{recovery ? 'Số ngày phục hồi' : 'Mức bất thường'}</th><th>Số người</th><th>Tỷ lệ</th></tr></thead>
          <tbody>
            {snap.buckets.map((b, i) => (
              <tr key={b.key}><td>{b.label}</td><td>{fmt(b.count)} người</td><td style={isOver(i) ? { color: 'var(--red2)', fontWeight: 600 } : undefined}>{Math.round(b.share * 100)}%</td></tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )

  const kpi = ready && (
    <div className="col" style={{ gap: '24px' }} key="kpi">
      <div className="card col" style={{ gap: '4px' }}>
        <span className="sm mut">
          {recovery ? 'Thời gian phục hồi thường gặp' : 'Người có mức bất thường cao'}{' '}
          <Info>{recovery ? 'Một nửa số người phục hồi nhanh hơn mức này.' : 'Tỷ lệ người có khoản chi được đánh giá khác thường ở mức cao.'}</Info>
        </span>
        <div className="num">{snap.kpi.value} <small>{recovery ? 'ngày' : '%'}</small></div>
      </div>
      <div className="card col hero" style={{ gap: '4px' }}>
        <span className="sm mut">{recovery ? `Người mất trên ${threshold} ngày để phục hồi` : 'Người có mức bất thường cao'}</span>
        <div className="num">{overShare}%</div>
        <p className="sm mut">{fmt(over)} trong {fmt(snap.cohort_count)} người</p>
      </div>
    </div>
  )

  const bars = ready && (
    <div className="card" key="cohort_bar">
      <h3>{recovery ? `Người mất trên ${threshold} ngày, theo quy mô khoản chi` : 'Người có mức bất thường cao, theo quy mô khoản chi'}</h3>
      <p className="sm mut">Mỗi thanh cho biết bao nhiêu % người trong từng mức chi {recovery ? `đã mất hơn ${threshold} ngày để phục hồi.` : 'có mức bất thường cao.'}</p>
      {snap.bands.map((b, i) => (
        <div className="br" key={b.label}>
          <div className="r">
            <span>{b.label} <span className="mut">({fmt(b.count)} người)</span></span>
            <b>{Math.round(b.rate * 100)}%</b>
          </div>
          <div className="bw">
            <div className={`bar${i === snap.bands.length - 1 ? ' m' : ''}`}><i style={{ width: `${Math.round(b.rate * 100)}%` }}></i></div>
            <span></span>
          </div>
        </div>
      ))}
    </div>
  )

  const blockCards = { distribution, kpi, cohort_bar: bars }
  const top = plan.blocks.filter((b) => b === 'distribution' || b === 'kpi')
  const rest = plan.blocks.filter((b) => b === 'cohort_bar')

  return (
    <>
      <div className="r">
        <div>
          <h2>{def.name} {!def.saved && <span className="chip">Chưa lưu</span>}</h2>
          <p className="sm mut">
            Nhóm {COHORTS[plan.cohort]} · {ready ? `${fmt(snap.cohort_count)} người · cập nhật ${snap.updated}` : 'chưa có số liệu để hiển thị'}
          </p>
        </div>
        <div className="rs">
          <button type="button" className="btn s" onClick={() => setShowThreshold((s) => !s)} disabled={!recovery}>{showThreshold && recovery ? 'Bỏ mốc so sánh' : '+ Thêm bộ lọc'}</button>
          <button type="button" className="btn s" onClick={addBlock} disabled={!missing.length || plan.blocks.length >= 4}>{missing.length ? '+ Thêm khối' : 'Đã đủ khối'}</button>
          <button type="button" className="btn" onClick={save}>Lưu dashboard</button>
        </div>
      </div>
      <div className="card" style={{ padding: '14px 18px' }}>
        <div className="rs">
          <div className="in" style={{ width: '250px' }}>
            <select aria-label="Chỉ số" style={SEL} value={plan.metric} onChange={(e) => set({ metric: e.target.value })}>
              {Object.entries(CATALOG).map(([k, m]) => <option key={k} value={k}>Chỉ số: {m.title}{m.available ? '' : ' (chưa có)'}</option>)}
            </select>
          </div>
          <div className="in" style={{ width: '250px' }}>
            <select aria-label="Nhóm" style={SEL} value={plan.cohort} onChange={(e) => set({ cohort: e.target.value })}>
              {Object.entries(COHORT_CHIP).map(([k, l]) => <option key={k} value={k}>Nhóm: {l}</option>)}
            </select>
          </div>
          <div className="in" style={{ width: '250px' }}>
            <select aria-label="Thời gian" style={SEL} value={plan.period_days} onChange={(e) => set({ period_days: Number(e.target.value) })}>
              {[...new Set([...PERIODS, plan.period_days])].sort((a, b) => a - b).map((n) => <option key={n} value={n}>Thời gian: {n} ngày gần nhất</option>)}
            </select>
          </div>
          {recovery && showThreshold && (
            <div className="in" style={{ width: '250px' }}>
              <select aria-label="Mốc so sánh" style={SEL} value={threshold} onChange={(e) => setThreshold(Number(e.target.value))}>
                <option value={30}>Mốc so sánh: 30 ngày</option>
                <option value={60}>Mốc so sánh: 60 ngày</option>
              </select>
            </div>
          )}
        </div>
      </div>

      {!ready && (
        <div className="card col" role="status">
          <h4>{snap.status === 'suppressed' ? 'Nhóm này chưa đủ lớn để hiển thị' : 'Chỉ số này chưa có số liệu'}</h4>
          <p className="sm mut">
            {snap.status === 'suppressed'
              ? `Nhóm chỉ có ${snap.cohort_count} người, thấp hơn mức tối thiểu ${snap.minimum_cohort} người. SBF làm vậy để bảo vệ quyền riêng tư của người dùng. Bạn thử mở rộng thời gian hoặc chọn nhóm khác nhé.`
              : 'Hiện SBF mới có số liệu cho thời gian phục hồi và mức bất thường. Bạn chọn một trong hai chỉ số này nhé.'}
          </p>
        </div>
      )}

      {ready && top.length > 0 && (
        <div className={top.length === 2 ? 'g g21' : 'g'} style={{ alignItems: 'start' }}>
          {top.map((b) => blockCards[b])}
        </div>
      )}
      {ready && rest.map((b) => blockCards[b])}
      {ready && (
        <div className="rs sm mut">
          <span>Khối đang hiển thị:</span>
          {plan.blocks.map((b) => (
            <span key={b} className="chip">
              {BLOCK_LABEL[b]}{' '}
              {plan.blocks.length > 1 && <button type="button" className="linkbtn" aria-label={`Bỏ khối ${BLOCK_LABEL[b]}`} onClick={() => removeBlock(b)} style={{ textDecoration: 'none' }}>✕</button>}
            </span>
          ))}
        </div>
      )}
    </>
  )
}
