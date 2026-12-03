import './live.css'

const NAMES = { low: 'Thấp', medium: 'Trung bình', high: 'Cao' }
const COLORS = { low: '#58b7a1', medium: '#edb65b', high: '#e17765' }
const number = (value) => new Intl.NumberFormat('vi-VN').format(value)

function Distribution({ rows }) {
  const total = rows.reduce((sum, row) => sum + row.events, 0)
  const segments = rows.map((row) => ({ ...row, share: total ? row.events / total : 0 }))
  const gradient = segments.map((row, index) => {
    const start = segments.slice(0, index).reduce((sum, item) => sum + item.share * 100, 0)
    return `${COLORS[row.bucket] || '#7f9cb8'} ${start}% ${start + row.share * 100}%`
  }).join(', ')
  return <div className="dash-distribution">
    <div className="dash-donut" style={{ background: `conic-gradient(${gradient})` }} role="img" aria-label={segments.map((row) => `${NAMES[row.bucket] || row.bucket}: ${row.events} báo cáo`).join(', ')}>
      <div><strong>{number(total)}</strong><span>báo cáo</span></div>
    </div>
    <div className="dash-legend">{segments.map((row) => <div key={row.bucket}>
      <i style={{ background: COLORS[row.bucket] || '#7f9cb8' }} />
      <span>{NAMES[row.bucket] || row.bucket}</span>
      <b>{Math.round(row.share * 100)}%</b><small>{number(row.events)} báo cáo · {number(row.users)} người</small>
    </div>)}</div>
  </div>
}

function Trend({ rows }) {
  if (!rows?.length) return <p className="dash-muted">Chưa đủ người trong từng tháng để hiển thị xu hướng.</p>
  const max = Math.max(...rows.map((row) => row.events), 1)
  return <div className="dash-trend" role="img" aria-label={rows.map((row) => `${row.bucket}: ${row.events} báo cáo`).join(', ')}>
    {rows.map((row) => <div className="dash-trend-item" key={row.bucket}>
      <b>{number(row.events)}</b><div><span style={{ height: `${Math.max(7, row.events / max * 100)}%` }} /></div>
      <small>{row.bucket.slice(5)}</small>
    </div>)}
  </div>
}

export default function DashboardCanvas({ data }) {
  if (!data) return null
  const demo = data.data_origin === 'synthetic'
  if (data.status !== 'ready') return <div className="dash-empty">
    <h3>Chưa thể hiển thị số liệu</h3>
    <p>{data.status === 'suppressed' ? `Một nhóm có ít hơn ${data.minimum_cohort || 50} người. Dashboard được ẩn để bảo vệ riêng tư.` : 'Chưa có dữ liệu tổng hợp hợp lệ.'}</p>
  </div>
  const distribution = data.blocks?.find((block) => block.type === 'distribution')
  const kpi = data.blocks?.find((block) => block.type === 'kpi')
  const trend = data.blocks?.find((block) => block.type === 'time_series')
  const rows = distribution?.data || []
  const eventTotal = rows.reduce((sum, row) => sum + row.events, 0)
  const leader = [...rows].sort((a, b) => b.events - a.events)[0]
  const leaderShare = leader && eventTotal ? Math.round(leader.events / eventTotal * 100) : 0
  return <section className="dash-canvas">
    <div className="dash-hero">
      <div><span className="dash-overline">Góc nhìn tổng hợp · {data.filters?.period_days} ngày</span>
        <h3>{data.question}</h3>
        <p>{leader ? `Mức ${NAMES[leader.bucket]?.toLowerCase() || leader.bucket} chiếm ${leaderShare}% số báo cáo trong phạm vi phân tích.` : 'Dữ liệu tổng hợp đã sẵn sàng.'}</p>
        <div className="dash-meta"><span>{demo ? 'Dữ liệu mô phỏng' : 'Dữ liệu hệ thống'}</span><span>Cập nhật {new Date(data.built_at).toLocaleString('vi-VN')}</span></div>
      </div>
      <div className="dash-hero-number"><strong>{number(data.cohort_count)}</strong><span>người trong phạm vi</span></div>
    </div>
    <div className="dash-grid">
      {kpi && <article className="dash-panel dash-kpi"><span>Chỉ số chính</span><strong>{kpi.data.value}<small>{kpi.unit}</small></strong><h4>{kpi.data.label}</h4><p>Trung bình trên các báo cáo đủ điều kiện trong phạm vi đã chọn.</p></article>}
      {distribution && <article className="dash-panel dash-dist"><div className="dash-panel-heading"><h4>Phân bố mức độ</h4><span>Theo báo cáo</span></div><Distribution rows={rows} /></article>}
      {trend && <article className="dash-panel dash-trend-panel"><div className="dash-panel-heading"><h4>Nhịp báo cáo theo tháng</h4><span>Số báo cáo · nhóm đủ 50 người</span></div><Trend rows={trend.data} /></article>}
    </div>
    <p className="dash-footnote">{demo ? 'Số liệu mô phỏng để thử dashboard; không phản ánh người dùng thật. ' : ''}Mỗi nhóm hiển thị có ít nhất 50 người. Chỉ số được tính từ báo cáo đã ghi nhận, không phải số dư tài khoản.</p>
  </section>
}
