import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { getSession } from '../services/authService.js'
import './live.css'
import DashboardCanvas from './DashboardCanvas.jsx'
import {
  addTransaction, confirmDashboard, createGoal, dashboard, defaults, deleteGoal,
  deleteMyData, draftDashboard, evaluate, getGoal, getReport, messageOf,
  savedDashboards, transactions, updateGoal,
} from '../services/finpath.js'

const money = (amount) => new Intl.NumberFormat('vi-VN').format(amount) + ' ₫'
const DEMO_CATEGORIES = {
  salary: 'Lương', rent: 'Tiền thuê nhà', utilities: 'Điện nước', phone: 'Điện thoại',
  'meal-commute': 'Ăn trưa và đi lại', groceries: 'Đi chợ', leisure: 'Giải trí',
  health: 'Y tế', repair: 'Sửa chữa', freelance: 'Thu nhập thêm',
}
const transactionLabel = (item) => item.source?.startsWith('demo:')
  ? `Dữ liệu mẫu · ${DEMO_CATEGORIES[item.source.slice(5)] || 'Giao dịch'}`
  : item.source === 'manual_cash' ? (item.direction === 'out' ? 'Tiền mặt · khoản chi' : 'Tiền mặt · khoản thu')
  : item.direction === 'out' ? 'Khoản chi' : 'Khoản thu'
const when = (value) => new Date(value).toLocaleString('vi-VN')
const today = () => new Date().toISOString().slice(0, 10)
const dateTime = (date) => new Date(`${date}T12:00:00`).toISOString()
const localNow = () => {
  const now = new Date()
  return new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 16)
}

function useRemote(loader, key = '') {
  const [result, setResult] = useState({ tag: null, data: null, error: '' })
  const [revision, setRevision] = useState(0)
  const tag = `${key}:${revision}`
  useEffect(() => {
    let active = true
    Promise.resolve().then(loader).then((value) => { if (active) setResult({ tag, data: value, error: '' }) })
      .catch((err) => { if (active) setResult({ tag, data: null, error: messageOf(err) }) })
    return () => { active = false }
  // loader is intentionally bound to the route; refresh is explicit.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tag])
  const loading = result.tag !== tag
  return { data: loading ? null : result.data, error: loading ? '' : result.error,
    loading, refresh: () => setRevision((r) => r + 1) }
}

function State({ loading, error }) {
  if (loading) return <div className="card user-state" role="status"><span className="user-spinner" />Đang tải dữ liệu…</div>
  if (error) return <div className="card user-state user-error" role="alert">{error}</div>
  return null
}

function ConfirmDialog({ title, description, busy, onConfirm, onCancel }) {
  return <div className="user-dialog-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) onCancel() }}><div className="user-dialog" role="alertdialog" aria-modal="true" aria-labelledby="user-dialog-title" aria-describedby="user-dialog-description"><span className="user-eyebrow">XÁC NHẬN THAO TÁC</span><h3 id="user-dialog-title">{title}</h3><p id="user-dialog-description">{description}</p><div className="rs"><button className="btn s" type="button" disabled={busy} onClick={onCancel}>Giữ lại</button><button className="btn user-danger" type="button" disabled={busy} onClick={onConfirm}>{busy ? 'Đang xử lý…' : 'Xác nhận xoá'}</button></div></div></div>
}

function Fact({ section }) {
  const facts = section.facts || {}
  let detail = null
  if (section.id === 'unusual') detail = facts.personal_extremeness_percentile != null
    ? `Mức khác biệt cá nhân: khoảng ${facts.personal_extremeness_percentile}%.` : null
  if (section.id === 'impact') detail = facts.spending_load_share
    ? `Khoản này tương đương ${Math.round(facts.spending_load_share.day_7 * 100)}% mức chi dự kiến trong 7 ngày và ${facts.equivalent_spending_days?.toFixed(1)} ngày chi tiêu điển hình.` : null
  if (section.id === 'action') detail = facts.reference_adjustment_per_day != null
    ? `Nếu tự cân đối trong ${facts.primary_horizon_days} ngày: tham chiếu ${money(facts.reference_adjustment_per_day)} mỗi ngày.` : null
  return <article className="card col user-report-section"><span className="user-eyebrow">{section.id === 'unusual' ? 'MỨC KHÁC THƯỜNG' : section.id === 'impact' ? 'ÁP LỰC CHI TIÊU' : 'GỢI Ý THAM KHẢO'}</span><h3>{section.heading}</h3><p>{detail || section.narrative}</p></article>
}

export function ReportFrame({ report }) {
  return <div className="col" style={{ gap: 16 }}>
    <div className="card user-report-hero"><span className="user-eyebrow">BÁO CÁO CÁ NHÂN</span><h3>{report.label}</h3><p>Phân tích dựa trên giao dịch quan sát được; không phải số dư tài khoản.</p></div>
    {report.status === 'insufficient_data' && <div className="card">Chưa đủ lịch sử để ước lượng tác động. Bạn vẫn có thể xem lại giao dịch.</div>}
    {report.sections?.map((section) => <Fact key={section.id} section={section} />)}
    <p className="sm mut user-coverage">Dựa trên {report.coverage?.observed_transaction_count ?? 0} giao dịch trong {report.coverage?.data_window_days ?? 90} ngày; độ phủ {report.coverage?.level || 'chưa rõ'}. {report.coverage?.note}</p>
  </div>
}

export function UserOverview() {
  const tx = useRemote(transactions)
  const goal = useRemote(getGoal)
  const [asOf] = useState(() => Date.now())
  const recent = (tx.data || []).filter((item) => new Date(item.occurred_at).getTime() >= asOf - 30 * 86400000 && new Date(item.occurred_at).getTime() <= asOf)
  const outgoing = recent.filter((item) => item.direction === 'out').reduce((sum, item) => sum + Number(item.amount), 0)
  const incoming = recent.filter((item) => item.direction === 'in').reduce((sum, item) => sum + Number(item.amount), 0)
  const weeks = Array.from({ length: 4 }, (_, index) => {
    const end = asOf - index * 7 * 86400000
    const start = end - 7 * 86400000
    return recent.filter((item) => item.direction === 'out' && new Date(item.occurred_at).getTime() >= start && new Date(item.occurred_at).getTime() < end).reduce((sum, item) => sum + Number(item.amount), 0)
  }).reverse()
  const largest = Math.max(...weeks, 1)
  return <div className="col user-view" style={{ gap: 20 }}>
    <div className="r user-heading"><div><span className="user-eyebrow">TÀI CHÍNH CỦA BẠN</span><h2>Nhịp tiền 30 ngày qua</h2><p className="sm mut">Tổng hợp từ các giao dịch đã ghi nhận, không phải số dư tài khoản.</p></div><div className="rs"><Link className="btn s" to="/user/lich-su">+ Nhập tiền mặt</Link><Link className="btn" to="/user/thu-khoan">Thử một khoản mới →</Link></div></div>
    <State loading={tx.loading || goal.loading} error={tx.error || goal.error} />
    {!tx.loading && !tx.error && <><div className="user-stats"><article className="user-stat user-stat-main"><span>Đã chi · 30 ngày</span><strong>{money(outgoing)}</strong><small>{recent.filter((item) => item.direction === 'out').length} khoản chi được ghi nhận</small></article><article className="user-stat"><span>Đã thu · 30 ngày</span><strong>{money(incoming)}</strong><small>{recent.filter((item) => item.direction === 'in').length} khoản thu được ghi nhận</small></article><article className="user-stat"><span>Giao dịch · 30 ngày</span><strong>{recent.length}</strong><small>Gồm khoản thu và khoản chi</small></article></div>
      <div className="user-split"><section className="card user-chart"><div className="r"><div><span className="user-eyebrow">DÒNG CHI</span><h3>Chi tiêu theo tuần</h3></div><span className="sm mut">4 tuần gần nhất</span></div><div className="user-bars" role="img" aria-label={`Chi tiêu bốn tuần gần nhất: ${weeks.map(money).join(', ')}`}>
        {weeks.map((value, index) => <div className="user-bar-col" key={index}><b>{money(value)}</b><div className="user-bar-track"><span style={{ height: `${Math.max(value ? 7 : 0, value / largest * 100)}%` }} /></div><small>Tuần {index + 1}</small></div>)}
      </div><p className="sm mut">Mỗi cột là tổng khoản chi trong 7 ngày. Chỉ tính dữ liệu đã ghi nhận.</p></section><section className="card user-goal-teaser"><span className="user-eyebrow">KẾ HOẠCH</span><h3>{goal.data ? goal.data.name : 'Một mục tiêu để hướng tới'}</h3>{goal.data ? <><p className="user-goal-value">{money(goal.data.target_amount)}</p><p className="sm mut">Ngày dự kiến: {new Date(goal.data.target_date).toLocaleDateString('vi-VN')}</p><p className="sm mut">Chưa có ước lượng tiến độ từ dữ liệu giao dịch.</p></> : <p>Đặt số tiền và thời hạn cho mục tiêu của bạn.</p>}<Link className="btn s" to="/user/ke-hoach">{goal.data ? 'Xem mục tiêu →' : 'Tạo mục tiêu →'}</Link></section></div>
      <section className="card user-recent"><div className="r"><div><span className="user-eyebrow">LỊCH SỬ</span><h3>Giao dịch gần đây</h3></div><Link to="/user/lich-su">Xem tất cả →</Link></div>{tx.data?.length ? tx.data.slice(0, 5).map((item) => <div className="row" key={item.id}><div className="i"><b>{transactionLabel(item)}</b><small>{when(item.occurred_at)}</small></div><b className={item.direction === 'out' ? 'user-out' : 'user-in'}>{item.direction === 'out' ? '−' : '+'}{money(item.amount)}</b><Link to={`/user/lich-su/bao-cao?tx=${item.id}`}>Báo cáo →</Link></div>) : <div className="user-empty"><p>Chưa có giao dịch. Nhập một khoản tiền mặt để bắt đầu.</p><Link className="btn" to="/user/lich-su">Nhập giao dịch</Link></div>}</section></>}
  </div>
}

export function UserHistory() {
  const remote = useRemote(transactions)
  const [amount, setAmount] = useState('')
  const [direction, setDirection] = useState('out')
  const [occurredAt, setOccurredAt] = useState(localNow)
  const [requestKey, setRequestKey] = useState(() => crypto.randomUUID())
  const [filter, setFilter] = useState('all')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  async function submit(event) {
    event.preventDefault()
    const timestamp = new Date(occurredAt)
    if (!Number.isFinite(timestamp.getTime()) || timestamp.getTime() > Date.now() + 60_000) {
      setError('Chọn ngày giờ hợp lệ, không ở tương lai.'); return
    }
    setBusy(true); setError('')
    try {
      await addTransaction({ amount: Number(amount), direction, occurred_at: timestamp.toISOString(), source: 'manual_cash', parse_confidence: 1, idempotency_key: requestKey })
      setAmount(''); setOccurredAt(localNow()); setRequestKey(crypto.randomUUID()); setFilter('all')
      setSuccess('Đã lưu giao dịch tiền mặt vào lịch sử.'); remote.refresh()
    } catch (err) { setError(messageOf(err)) }
    finally { setBusy(false) }
  }
  const rows = remote.data?.filter((item) => filter === 'all' || item.direction === filter) || []
  return <div className="col user-view" style={{ gap: 18 }}><div className="user-heading"><span className="user-eyebrow">DỮ LIỆU CỦA BẠN</span><h2>Lịch sử giao dịch</h2><p className="sm mut">Xem khoản đã ghi nhận và thêm giao dịch tiền mặt.</p></div>
    <form className="card col user-cash-card" onSubmit={submit} style={{ gap: 12 }}><span className="user-eyebrow">THÊM MỚI</span><h3>Giao dịch tiền mặt</h3><div className="cash-fields"><label>Số tiền (₫)<input className="in" type="number" min="1" max="1000000000" step="1" required value={amount} onChange={(e) => { setAmount(e.target.value); setRequestKey(crypto.randomUUID()); setSuccess('') }} /></label><label>Loại giao dịch<select className="in" value={direction} onChange={(e) => { setDirection(e.target.value); setRequestKey(crypto.randomUUID()); setSuccess('') }}><option value="out">Chi tiền mặt</option><option value="in">Thu tiền mặt</option></select></label><label>Thời gian giao dịch<input className="in" type="datetime-local" required max={localNow()} value={occurredAt} onChange={(e) => { setOccurredAt(e.target.value); setRequestKey(crypto.randomUUID()); setSuccess('') }} /></label></div><div className="rs"><button className="btn" disabled={busy}>{busy ? 'Đang lưu…' : 'Lưu giao dịch'}</button><span className="sm mut">Theo giờ trên thiết bị của bạn.</span></div><p className="sm mut">Chỉ lưu số tiền, loại giao dịch và thời gian. Không nhập OTP hoặc thông báo ngân hàng.</p>{success && <p className="user-success" role="status">{success}</p>}{error && <p className="user-inline-error" role="alert">{error}</p>}</form>
    <State loading={remote.loading} error={remote.error} />
    <div className="card user-history-list" style={{ maxHeight: 650, overflowY: 'auto' }}><div className="r"><div><span className="user-eyebrow">DÒNG TIỀN</span><h3>Đã ghi nhận</h3></div><select aria-label="Lọc chiều tiền" className="in" value={filter} onChange={(e) => setFilter(e.target.value)}><option value="all">Tất cả</option><option value="in">Tiền vào</option><option value="out">Tiền ra</option></select></div>{!remote.loading && (rows.length ? rows.map((item) => <div className="row" key={item.id}><div className="i"><b>{transactionLabel(item)}</b><small>{when(item.occurred_at)}</small></div><b className={item.direction === 'out' ? 'user-out' : 'user-in'}>{item.direction === 'out' ? '−' : '+'}{money(item.amount)}</b><Link to={`/user/lich-su/bao-cao?tx=${item.id}`}>Xem báo cáo →</Link></div>) : <div className="user-empty"><p>Không có giao dịch phù hợp.</p></div>)}</div>
  </div>
}

export function UserGoal() {
  const remote = useRemote(getGoal)
  return <div className="col user-view" style={{ gap: 18 }}><div className="user-heading"><span className="user-eyebrow">KẾ HOẠCH CỦA BẠN</span><h2>Một mục tiêu rõ ràng</h2><p className="sm mut">Đặt điều bạn muốn hướng tới và chỉnh sửa khi kế hoạch thay đổi.</p></div><State loading={remote.loading} error={remote.error} />{!remote.loading && !remote.error && <GoalEditor key={JSON.stringify(remote.data)} remote={remote} />}</div>
}

function GoalEditor({ remote }) {
  const [name, setName] = useState(remote.data?.name || '')
  const [amount, setAmount] = useState(remote.data?.target_amount ? String(remote.data.target_amount) : '')
  const [date, setDate] = useState(remote.data?.target_date?.slice(0, 10) || today())
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [confirm, setConfirm] = useState(false)
  async function submit(event) {
    event.preventDefault(); setBusy(true); setError('')
    try {
      const payload = { name, target_amount: Number(amount), target_date: dateTime(date) }
      if (remote.data) await updateGoal(payload)
      else await createGoal(payload)
      remote.refresh()
    } catch (err) { setError(messageOf(err)) }
    finally { setBusy(false) }
  }
  async function remove() { setBusy(true); setError(''); try { await deleteGoal(); setConfirm(false); remote.refresh() } catch (err) { setError(messageOf(err)); setConfirm(false) } finally { setBusy(false) } }
  return <div className="card col user-form-card" style={{ gap: 14 }}><span className="user-eyebrow">MỤC TIÊU CỦA BẠN</span><h3>{remote.data ? 'Điều chỉnh kế hoạch' : 'Tạo một mục tiêu'}</h3><p className="sm mut">Bạn có thể lưu một mục tiêu. SBF chưa ước lượng tiến độ hoặc ngày đạt mục tiêu từ lịch sử.</p><form className="col" style={{ gap: 12 }} onSubmit={submit}><label>Tên mục tiêu<input className="in" required maxLength="80" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ví dụ: Quỹ dự phòng" /></label><label>Số tiền đích (₫)<input className="in" type="number" min="1" required value={amount} onChange={(e) => setAmount(e.target.value)} /></label><label>Ngày dự kiến<input className="in" type="date" required value={date} onChange={(e) => setDate(e.target.value)} /></label><div className="rs"><button className="btn" disabled={busy}>{busy ? 'Đang lưu…' : remote.data ? 'Lưu thay đổi' : 'Tạo mục tiêu'}</button>{remote.data && <button className="btn s" type="button" onClick={() => setConfirm(true)}>Xoá mục tiêu</button>}</div></form>{error && <p className="user-inline-error" role="alert">{error}</p>}{confirm && <ConfirmDialog title="Xoá mục tiêu này?" description="Tên, số tiền đích và thời hạn sẽ bị xoá. Giao dịch của bạn vẫn được giữ." busy={busy} onCancel={() => setConfirm(false)} onConfirm={remove} />}</div>
}

export function UserReport() {
  const [params] = useSearchParams()
  const id = params.get('tx')
  const remote = useRemote(() => getReport(id), id)
  return <div className="col user-view" style={{ gap: 18 }}><div className="r user-heading"><div><span className="user-eyebrow">PHÂN TÍCH GIAO DỊCH</span><h2>Báo cáo của bạn</h2></div><Link className="btn s" to="/user/lich-su">← Về lịch sử</Link></div>{!id ? <div className="card user-empty"><p>Chọn một giao dịch trong Lịch sử để xem báo cáo.</p><Link className="btn" to="/user/lich-su">Mở lịch sử</Link></div> : <><State loading={remote.loading} error={remote.error} />{remote.data && <ReportFrame report={remote.data} />}</>}</div>
}

export function UserTry() {
  const navigate = useNavigate()
  const [direction, setDirection] = useState('out')
  const [amount, setAmount] = useState('')
  const [date, setDate] = useState(today())
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function submit(event) {
    event.preventDefault(); setBusy(true); setError('')
    try { const result = await evaluate({ amount: Number(amount), direction, occurred_at: dateTime(date) }); navigate('/user/thu-khoan/ket-qua', { state: { result } }) }
    catch (err) { setError(messageOf(err)) }
    finally { setBusy(false) }
  }
  return <div className="col user-view" style={{ gap: 18 }}><div className="user-heading"><span className="user-eyebrow">THỬ TRƯỚC KHI QUYẾT ĐỊNH</span><h2>Nếu có thêm khoản này?</h2><p className="sm mut">Xem một khoản thu hoặc chi có thể khác nhịp giao dịch đã ghi nhận ra sao.</p></div><form className="card col user-form-card" onSubmit={submit} style={{ gap: 14 }}><span className="user-eyebrow">KỊCH BẢN MỚI</span><h3>Thông tin khoản dự tính</h3><label>Loại<select className="in" value={direction} onChange={(e) => setDirection(e.target.value)}><option value="out">Khoản chi</option><option value="in">Khoản thu</option></select></label><label>Số tiền (₫)<input className="in" type="number" min="1" required value={amount} onChange={(e) => setAmount(e.target.value)} /></label><label>Ngày dự kiến<input className="in" type="date" required value={date} onChange={(e) => setDate(e.target.value)} /></label><button className="btn" disabled={busy}>{busy ? 'Đang phân tích…' : 'Xem phân tích →'}</button><p className="sm mut">Kịch bản này không được ghi vào lịch sử giao dịch.</p>{error && <p className="user-inline-error" role="alert">{error}</p>}</form></div>
}

export function UserTryResult({ result }) {
  return <div className="col user-view" style={{ gap: 18 }}><div className="r user-heading"><div><span className="user-eyebrow">KỊCH BẢN CỦA BẠN</span><h2>Kết quả dự tính</h2></div><Link className="btn s" to="/user/thu-khoan">← Thử khoản khác</Link></div>{result ? <ReportFrame report={result} /> : <div className="card user-empty"><p>Kịch bản chỉ giữ trong lần xem này. Hãy nhập lại để phân tích.</p><Link className="btn" to="/user/thu-khoan">Tạo kịch bản</Link></div>}</div>
}

function ScenarioResult() {
  const location = useLocation()
  return <UserTryResult result={location.state?.result} />
}

export function UserSettings() {
  const [message, setMessage] = useState('')
  const [confirm, setConfirm] = useState(false)
  const [busy, setBusy] = useState(false)
  async function erase() { setBusy(true); try { await deleteMyData(); setMessage('Đã xoá giao dịch và mục tiêu của bạn.'); setConfirm(false) } catch (err) { setMessage(messageOf(err)); setConfirm(false) } finally { setBusy(false) } }
  return <div className="col user-view" style={{ gap: 18 }}><div className="user-heading"><span className="user-eyebrow">TÀI KHOẢN</span><h2>Cài đặt & dữ liệu</h2><p className="sm mut">Kiểm soát những gì bạn đã lưu trong SBF.</p></div><div className="card user-form-card"><span className="user-eyebrow">HỒ SƠ</span><h3>{getSession()?.name || 'Tài khoản của bạn'}</h3><p>Giao dịch đã chuẩn hoá và một mục tiêu được dùng để tạo báo cáo. SBF không yêu cầu OTP hoặc mật khẩu ngân hàng.</p></div><div className="card user-form-card user-danger-zone"><span className="user-eyebrow">QUYỀN KIỂM SOÁT</span><h3>Xoá dữ liệu cá nhân</h3><p>Thao tác này xoá toàn bộ giao dịch và mục tiêu đã lưu, không thể hoàn tác.</p><button className="btn s" type="button" onClick={() => setConfirm(true)}>Xoá dữ liệu của tôi</button>{message && <p role="status">{message}</p>}</div>{confirm && <ConfirmDialog title="Xoá toàn bộ dữ liệu?" description="Tất cả giao dịch và mục tiêu của bạn sẽ bị xoá vĩnh viễn. Tài khoản đăng nhập vẫn còn." busy={busy} onCancel={() => setConfirm(false)} onConfirm={erase} />}</div>
}

const METRIC_LABELS = { impact_score: 'Áp lực so với nhịp chi tiêu dự kiến', anomaly_level: 'Mức khác thường so với thói quen', recovery_days: 'Thời gian phục hồi', high_impact_rate_by_group: 'Tỷ lệ khoản chi áp lực cao theo nhóm', high_anomaly_rate_by_group: 'Tỷ lệ khoản chi khác thường theo nhóm' }
const COHORT_LABELS = { all: 'tất cả người dùng', large_spend: 'khoản chi lớn', has_goal: 'người có mục tiêu', no_goal: 'người chưa có mục tiêu' }
const BLOCK_LABELS = { distribution: 'Phân bố', kpi: 'Chỉ số tổng hợp', cohort_bar: 'So sánh nhóm', time_series: 'Theo thời gian', amount_comparison: 'So sánh theo quy mô khoản chi' }

function Snapshot({ data }) {
  return <DashboardCanvas data={data} />
}

export function AdminOverview() {
  const remote = useRemote(defaults)
  return <div className="col" style={{ gap: 18 }}><div className="r"><h2>Tổng quan phân tích</h2><Link className="btn" to="/admin/tao-dashboard">Tạo dashboard từ câu hỏi</Link></div><State loading={remote.loading} error={remote.error} />{remote.data?.map((item) => <Snapshot key={item.definition_id} data={item} />)}</div>
}

export function AdminAsk() {
  const navigate = useNavigate()
  const [prompt, setPrompt] = useState('')
  const [clarification, setClarification] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function requestDraft(choice = null) {
    setBusy(true); setError('')
    try {
      const result = await draftDashboard(prompt, choice)
      if (result.status === 'needs_clarification') { setClarification(result); return }
      if (result.status !== 'draft') { setError('Câu hỏi có thông tin nhạy cảm hoặc yêu cầu không được hỗ trợ. Hãy viết lại ở mức tổng hợp.'); return }
      setClarification(null)
      sessionStorage.setItem('sbf_dashboard_draft', JSON.stringify(result))
      navigate('/admin/tao-dashboard/xac-nhan')
    } catch (err) { setError(messageOf(err)) } finally { setBusy(false) }
  }
  return <div className="col" style={{ gap: 18 }}><h2>Tạo dashboard</h2><form className="card col" onSubmit={(event) => { event.preventDefault(); requestDraft() }} style={{ gap: 14 }}><label htmlFor="admin-question">Bạn muốn hiểu điều gì từ dữ liệu?</label><textarea id="admin-question" className="in" style={{ minHeight: 130 }} value={prompt} maxLength="500" required onChange={(e) => { setPrompt(e.target.value); setClarification(null) }} placeholder="Ví dụ: Gần đây khoản chi nào đáng chú ý hơn, và ở nhóm nào?" /><p className="sm mut">Hãy hỏi ở mức tổng hợp, không nhập tên, số điện thoại hoặc dữ liệu cá nhân.</p><button className="btn" disabled={busy}>{busy ? 'Đang phân tích…' : 'Tiếp tục'}</button>{error && <p role="alert">{error}</p>}</form>{clarification && <div className="card col" style={{ gap: 12 }} role="group" aria-label="Làm rõ câu hỏi"><h3>{clarification.question}</h3><p>Chọn cách hiểu phù hợp; SBF sẽ trình bày lại để bạn xác nhận trước khi dựng dashboard.</p><div className="rs" style={{ flexWrap: 'wrap', gap: 10 }}>{clarification.options?.map((option) => <button key={option.id} type="button" className="btn s" disabled={busy} onClick={() => requestDraft(option.id)}>{option.label}</button>)}</div></div>}</div>
}

export function AdminConfirm() {
  const navigate = useNavigate()
  const draft = JSON.parse(sessionStorage.getItem('sbf_dashboard_draft') || 'null')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function submit() { setBusy(true); setError(''); try { const result = await confirmDashboard(draft); navigate(`/admin/tao-dashboard/ket-qua?id=${result.definition.id}`) } catch (err) { setError(messageOf(err)) } finally { setBusy(false) } }
  if (!draft) return <div className="card">Chưa có câu hỏi. <Link to="/admin/tao-dashboard">Bắt đầu tạo dashboard</Link></div>
  return <div className="col" style={{ gap: 18 }}><h2>Xác nhận cách hiểu</h2><div className="card col" style={{ gap: 12 }}><h3>{draft.question}</h3><p>{draft.interpretation}</p><p>Chỉ số: <b>{METRIC_LABELS[draft.metric] || draft.metric}</b> · phạm vi: <b>{draft.metric.endsWith('_rate_by_group') ? 'so sánh bốn nhóm' : COHORT_LABELS[draft.cohort] || draft.cohort}</b> · thời gian: <b>{draft.period_days} ngày</b></p><p>Khối hiển thị: {draft.blocks.map((block) => BLOCK_LABELS[block] || block).join(', ')}</p><p className="sm mut">BE chỉ dùng SQL template đã duyệt và kiểm tra ngưỡng nhóm trước khi trả dữ liệu.</p><div className="rs"><button className="btn" onClick={submit} disabled={busy}>{busy ? 'Đang dựng…' : 'Dựng dashboard'}</button><Link className="btn s" to="/admin/tao-dashboard">Sửa câu hỏi</Link></div>{error && <p role="alert">{error}</p>}</div></div>
}

export function AdminResult() {
  const [params] = useSearchParams()
  const id = params.get('id')
  const remote = useRemote(() => dashboard(id), id)
  return <div className="col" style={{ gap: 18 }}><div className="r"><h2>Dashboard đã tạo</h2><Link to="/admin/da-luu">Dashboard đã lưu</Link></div>{!id ? <p className="card">Chọn dashboard đã lưu để xem.</p> : <><State loading={remote.loading} error={remote.error} /><Snapshot data={remote.data} /></>}</div>
}

export function AdminSaved() {
  const remote = useRemote(savedDashboards)
  return <div className="col" style={{ gap: 18 }}><div className="r"><h2>Dashboard đã lưu</h2><Link className="btn" to="/admin/tao-dashboard">Tạo mới</Link></div><State loading={remote.loading} error={remote.error} /><div className="card">{remote.data?.length ? remote.data.map((item) => <div className="row" key={item.id}><div className="i"><b>{item.plan.question}</b><small>{when(item.created_at)}</small></div><Link to={`/admin/tao-dashboard/ket-qua?id=${item.id}`}>Mở ›</Link></div>) : <p>Chưa có dashboard đã lưu.</p>}</div></div>
}

export { ScenarioResult }
