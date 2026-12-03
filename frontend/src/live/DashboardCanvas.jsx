import './live.css'

const NAMES = { low: 'Thấp', medium: 'Vừa', high: 'Cao' }
const COLORS = { low: '#58b7a1', medium: '#edb65b', high: '#e17765' }
const number = (value) => new Intl.NumberFormat('vi-VN').format(value)
const GROUP_NAMES = {
  'goal-0-large-0': 'Chưa có mục tiêu · khoản chi dưới 3 triệu',
  'goal-0-large-1': 'Chưa có mục tiêu · khoản chi từ 3 triệu',
  'goal-1-large-0': 'Có mục tiêu · khoản chi dưới 3 triệu',
  'goal-1-large-1': 'Có mục tiêu · khoản chi từ 3 triệu',
}

function GroupComparison({ data, rows, demo }) {
  const ranked = [...rows].sort((a, b) => b.rate - a.rate)
  const leader = ranked[0]
  const impact = data.blocks?.[0]?.metric === 'high_impact_rate_by_group'
  const subject = impact ? 'điểm áp lực từ 66/100' : 'mức khác thường cao'
  return <section className="dash-canvas">
    <div className="dash-hero">
      <div><span className="dash-overline">So sánh bốn nhóm · {data.filters?.period_days} ngày</span>
        <h3>{data.question}</h3>
        <p>{leader ? `${GROUP_NAMES[leader.bucket]} có tỷ lệ cao nhất: ${leader.high_events}/${leader.events} báo cáo có ${subject}.` : 'Chưa có nhóm đủ dữ liệu.'}</p>
        <div className="dash-meta"><span>{number(data.cohort_count)} người trong phạm vi</span><span>{demo ? 'Dữ liệu mô phỏng' : 'Dữ liệu hệ thống'}</span></div>
      </div>
      {leader && <div className="dash-hero-number"><strong>{leader.rate}%</strong><span>tỷ lệ cao nhất trong bốn nhóm</span></div>}
    </div>
    <article className="dash-panel dash-group-panel"><div className="dash-panel-heading"><h4>{impact ? 'Tỷ lệ khoản chi gây áp lực cao theo nhóm' : 'Tỷ lệ khoản chi khác thường mức cao theo nhóm'}</h4><span>{impact ? 'Điểm từ 66/100' : 'So với thói quen cá nhân'}</span></div>
      <div className="dash-group-list">{ranked.map((row) => <div className="dash-group-row" key={row.bucket}>
        <div><b>{GROUP_NAMES[row.bucket] || row.bucket}</b><small>{number(row.high_events)} / {number(row.events)} báo cáo · {number(row.users)} người</small></div>
        <div className="dash-group-track"><span style={{ width: `${row.rate}%` }} /></div><strong>{row.rate}%</strong>
      </div>)}</div>
    </article>
    <p className="dash-footnote">{demo ? 'Dữ liệu mô phỏng để thử dashboard. ' : ''}Tỷ lệ = số báo cáo có {subject} chia tổng báo cáo khoản chi của từng nhóm. Một người có thể xuất hiện ở nhiều nhóm qua thời gian. Mỗi nhóm và phần mức cao đều có ít nhất 50 người.</p>
  </section>
}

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

function SeverityBars({ rows }) {
  const total = rows.reduce((sum, row) => sum + row.events, 0)
  return <div className="dash-severity-list">{rows.map((row) => {
    const share = total ? row.events / total * 100 : 0
    return <div className="dash-severity-row" key={row.bucket}>
      <div><b>{NAMES[row.bucket] || row.bucket}</b><span>{number(row.events)} báo cáo</span></div>
      <div className="dash-severity-track"><span style={{ width: `${share}%`, background: COLORS[row.bucket] || '#7f9cb8' }} /></div>
      <strong>{Math.round(share)}%</strong>
    </div>
  })}</div>
}

function Trend({ rows }) {
  if (!rows?.length) return <p className="dash-muted">Chưa có tháng trọn vẹn nào đủ 50 người để hiển thị.</p>
  const max = Math.max(...rows.map((row) => row.events), 1)
  return <div className="dash-trend" role="img" aria-label={rows.map((row) => `${row.bucket}: ${row.events} báo cáo`).join(', ')}>
    {rows.map((row) => <div className="dash-trend-item" key={row.bucket}>
      <b>{number(row.events)}</b><div><span style={{ height: `${Math.max(7, row.events / max * 100)}%` }} /></div>
      <small>{row.bucket.slice(5)}</small>
    </div>)}
  </div>
}

function AmountComparison({ rows }) {
  if (rows.length !== 2) return <p className="dash-muted">Chưa đủ dữ liệu ở cả hai mức khoản chi.</p>
  return <div className="dash-amount-list">{rows.map((row) => <div className="dash-amount-row" key={row.bucket}>
    <div><b>{row.bucket === 'large' ? 'Khoản chi từ 3 triệu' : 'Khoản chi dưới 3 triệu'}</b><small>{number(row.events)} báo cáo · {number(row.users)} người</small></div>
    <div className="dash-amount-track"><span style={{ width: `${row.score}%` }} /></div><strong>{row.score}<small>/100</small></strong>
  </div>)}</div>
}

function AnomalyTrend({ rows }) {
  if (rows.length < 2) return <p className="dash-muted">Cần ít nhất hai tháng trọn vẹn, mỗi tháng có từ 50 người ở mức cao.</p>
  const points = rows.map((row, index) => `${12 + index * 76 / (rows.length - 1)},${88 - row.rate * 0.75}`).join(' ')
  return <div className="dash-line-wrap"><svg className="dash-line" viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label={rows.map((row) => `${row.bucket}: ${row.rate}% mức cao`).join(', ')}>
    <line x1="8" x2="92" y1="88" y2="88" stroke="#dbe5e6" strokeWidth="1" />
    <polyline points={points} fill="none" stroke="#d97764" strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
    {rows.map((row, index) => <circle key={row.bucket} cx={12 + index * 76 / (rows.length - 1)} cy={88 - row.rate * 0.75} r="2.2" fill="#d97764" />)}
  </svg><div className="dash-line-labels">{rows.map((row) => <div key={row.bucket}><b>{row.rate}%</b><small>{row.bucket}</small></div>)}</div></div>
}

export default function DashboardCanvas({ data }) {
  if (!data) return null
  const demo = data.data_origin === 'synthetic'
  if (data.status !== 'ready') return <div className="dash-empty">
    <h3>Chưa thể hiển thị số liệu</h3>
    <p>{data.status === 'suppressed' ? `Một nhóm có ít hơn ${data.minimum_cohort || 50} người. Dashboard được ẩn để bảo vệ riêng tư.` : 'Chưa có dữ liệu tổng hợp hợp lệ.'}</p>
  </div>
  const group = data.blocks?.find((block) => block.type === 'cohort_bar' && ['high_impact_rate_by_group', 'high_anomaly_rate_by_group'].includes(block.metric))
  if (group) return <GroupComparison data={data} rows={group.data || []} demo={demo} />
  const distribution = data.blocks?.find((block) => block.type === 'distribution')
  const kpi = data.blocks?.find((block) => block.type === 'kpi')
  const trend = data.blocks?.find((block) => block.type === 'time_series')
  const amount = data.blocks?.find((block) => block.type === 'amount_comparison')
  const metric = distribution?.metric || kpi?.metric || trend?.metric
  const isImpact = metric === 'impact_score'
  const isAnomaly = metric === 'anomaly_level'
  const rows = distribution?.data || []
  const eventTotal = rows.reduce((sum, row) => sum + row.events, 0)
  const high = rows.find((row) => row.bucket === 'high')
  const highShare = eventTotal ? Math.round((high?.events || 0) / eventTotal * 100) : 0
  const explanation = isImpact
    ? 'Điểm áp lực so khoản chi với mức chi dự kiến trong 7, 14 và 30 ngày; không dựa trên số dư tài khoản.'
    : isAnomaly ? 'Mức khác thường được so với lịch sử giao dịch đã quan sát của từng người.' : 'Ước tính từ mô hình cũ; không phải thời gian phục hồi đã quan sát.'
  return <section className="dash-canvas">
    <div className="dash-hero">
      <div><span className="dash-overline">Kết quả chính</span>
        <h3>{data.question}</h3>
        <p>{explanation}</p>
        <div className="dash-meta"><span>{number(data.cohort_count)} người trong phạm vi</span>{kpi && <span>{isImpact ? 'Điểm áp lực trung bình' : kpi.data.label}: {kpi.data.value}{isImpact ? '/100' : kpi.unit}</span>}<span>{demo ? 'Dữ liệu mô phỏng' : 'Dữ liệu hệ thống'}</span></div>
      </div>
      {distribution && (isImpact || isAnomaly) && <div className="dash-hero-number"><strong>{highShare}%</strong><span>{isImpact ? 'báo cáo khoản chi có áp lực cao' : 'báo cáo khoản chi khác thường mức cao'}</span></div>}
    </div>
    <div className="dash-grid">
      {distribution && <article className="dash-panel dash-dist"><div className="dash-panel-heading"><h4>{isImpact ? 'Các khoản chi gây áp lực ở mức nào?' : isAnomaly ? 'Các khoản chi khác thường ở mức nào?' : 'Thời gian phục hồi ước tính phân bố ra sao?'}</h4><span>Theo số báo cáo</span></div>{isAnomaly ? <SeverityBars rows={rows} /> : <Distribution rows={rows} />}</article>}
      {amount && <article className="dash-panel dash-trend-panel"><div className="dash-panel-heading"><h4>Khoản chi lớn gây áp lực hơn bao nhiêu?</h4><span>Điểm áp lực trung bình</span></div><AmountComparison rows={amount.data} /></article>}
      {trend && <article className="dash-panel dash-trend-panel"><div className="dash-panel-heading"><h4>{isAnomaly ? 'Tỷ lệ khoản chi khác thường mức cao' : 'Số lần phân tích khoản chi theo tháng'}</h4><span>Tháng trọn vẹn · đủ 50 người</span></div>{isAnomaly ? <AnomalyTrend rows={trend.data} /> : <Trend rows={trend.data} />}</article>}
    </div>
    <p className="dash-footnote">{demo ? 'Số liệu mô phỏng để thử dashboard; không phản ánh người dùng thật. ' : ''}Tỷ trọng tính trên số báo cáo phân tích; một người có thể có nhiều báo cáo. Các nhóm hiển thị có ít nhất 50 người.{isAnomaly ? ' Xu hướng là tỷ lệ báo cáo mức cao trong từng tháng đủ điều kiện, không phải số cảnh báo đã gửi.' : amount ? ' So sánh theo quy mô khoản chi dùng điểm áp lực trung bình, không dựa trên số dư.' : ' Biểu đồ tháng thể hiện số báo cáo được tạo.'}</p>
  </section>
}
