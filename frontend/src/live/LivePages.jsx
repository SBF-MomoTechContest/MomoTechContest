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
  if (loading) return <p className="card">Đang tải dữ liệu…</p>
  if (error) return <p className="card" role="alert">{error}</p>
  return null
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
  return <article className="card col"><h3>{section.heading}</h3><p>{detail || section.narrative}</p></article>
}

export function ReportFrame({ report }) {
  return <div className="col" style={{ gap: 16 }}>
    <div className="card"><span className="chip">{report.label}</span><p className="mut sm">Chỉ phản ánh giao dịch quan sát được; không phải số dư tài khoản.</p></div>
    {report.status === 'insufficient_data' && <div className="card">Chưa đủ lịch sử để ước lượng tác động. Bạn vẫn có thể xem lại giao dịch.</div>}
    {report.sections?.map((section) => <Fact key={section.id} section={section} />)}
    <p className="sm mut">Dựa trên {report.coverage?.observed_transaction_count ?? 0} giao dịch trong {report.coverage?.data_window_days ?? 90} ngày; độ phủ {report.coverage?.level || 'chưa rõ'}. {report.coverage?.note}</p>
  </div>
}

export function UserOverview() {
  const tx = useRemote(transactions)
  const goal = useRemote(getGoal)
  return <div className="col" style={{ gap: 20 }}>
    <div className="r"><div><h2>Tổng quan</h2><p className="sm mut">Dữ liệu giao dịch đã ghi nhận</p></div><div className="rs"><Link className="btn s" to="/user/lich-su">Nhập tiền mặt</Link><Link className="btn" to="/user/thu-khoan">Thử khoản chi/thu</Link></div></div>
    <State loading={tx.loading || goal.loading} error={tx.error || goal.error} />
    {!tx.loading && !tx.error && <div className="g g2">
      <div className="card"><h3>Giao dịch gần đây</h3>{tx.data?.length ? tx.data.slice(0, 5).map((item) => <div className="row" key={item.id}><div className="i"><b>{transactionLabel(item)}</b><small>{when(item.occurred_at)}</small></div><b>{money(item.amount)}</b><Link to={`/user/lich-su/bao-cao?tx=${item.id}`}>Xem báo cáo</Link></div>) : <p>Chưa có giao dịch. Hãy nhập một khoản tiền mặt ở Lịch sử.</p>}<Link className="btn s" to="/user/lich-su">Xem lịch sử</Link></div>
      <div className="card"><h3>Mục tiêu của bạn</h3>{goal.data ? <><b>{goal.data.name}</b><p>Đích: {money(goal.data.target_amount)} · {new Date(goal.data.target_date).toLocaleDateString('vi-VN')}</p><p className="sm mut">Chưa ước lượng tiến độ hoặc ngày đạt mục tiêu từ lịch sử giao dịch.</p></> : <p>Chưa có mục tiêu.</p>}<Link className="btn s" to="/user/ke-hoach">Quản lý mục tiêu</Link></div>
    </div>}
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
  return <div className="col" style={{ gap: 18 }}><h2>Lịch sử giao dịch</h2>
    <form className="card col" onSubmit={submit} style={{ gap: 12 }}><h3>Thêm giao dịch tiền mặt</h3><div className="cash-fields"><label>Số tiền (₫)<input className="in" type="number" min="1" max="1000000000" step="1" required value={amount} onChange={(e) => { setAmount(e.target.value); setRequestKey(crypto.randomUUID()); setSuccess('') }} /></label><label>Loại giao dịch<select className="in" value={direction} onChange={(e) => { setDirection(e.target.value); setRequestKey(crypto.randomUUID()); setSuccess('') }}><option value="out">Chi tiền mặt</option><option value="in">Thu tiền mặt</option></select></label><label>Thời gian giao dịch<input className="in" type="datetime-local" required max={localNow()} value={occurredAt} onChange={(e) => { setOccurredAt(e.target.value); setRequestKey(crypto.randomUUID()); setSuccess('') }} /></label></div><button className="btn" disabled={busy}>{busy ? 'Đang lưu…' : 'Lưu giao dịch tiền mặt'}</button><p className="sm mut">Chọn thời điểm thực tế theo giờ trên thiết bị. Chỉ lưu số tiền, loại giao dịch và thời gian; không nhập OTP hay thông báo ngân hàng.</p>{success && <p role="status">{success}</p>}{error && <p role="alert">{error}</p>}</form>
    <State loading={remote.loading} error={remote.error} />
    <div className="card" style={{ maxHeight: 560, overflowY: 'auto' }}><div className="r"><h3>Đã ghi nhận</h3><select aria-label="Lọc chiều tiền" className="in" value={filter} onChange={(e) => setFilter(e.target.value)}><option value="all">Tất cả</option><option value="in">Tiền vào</option><option value="out">Tiền ra</option></select></div>{rows.length ? rows.map((item) => <div className="row" key={item.id}><div className="i"><b>{transactionLabel(item)}</b><small>{when(item.occurred_at)}</small></div><b>{item.direction === 'out' ? '−' : '+'}{money(item.amount)}</b><Link to={`/user/lich-su/bao-cao?tx=${item.id}`}>Báo cáo ›</Link></div>) : <p>Không có giao dịch phù hợp.</p>}</div>
  </div>
}

export function UserGoal() {
  const remote = useRemote(getGoal)
  return <div className="col" style={{ gap: 18 }}><h2>Kế hoạch</h2><State loading={remote.loading} error={remote.error} />{!remote.loading && !remote.error && <GoalEditor key={JSON.stringify(remote.data)} remote={remote} />}</div>
}

function GoalEditor({ remote }) {
  const [name, setName] = useState(remote.data?.name || '')
  const [amount, setAmount] = useState(remote.data?.target_amount ? String(remote.data.target_amount) : '')
  const [date, setDate] = useState(remote.data?.target_date?.slice(0, 10) || today())
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function submit(event) {
    event.preventDefault(); setBusy(true); setError('')
    try {
      const payload = { name, target_amount: Number(amount), target_date: dateTime(date) }
      if (remote.data) await updateGoal(payload)
      else await createGoal(payload)
      remote.refresh()
    } catch (err) { const message = messageOf(err); setError(message); if (err.response?.status === 409) window.alert(message) }
    finally { setBusy(false) }
  }
  async function remove() { if (window.confirm('Xoá mục tiêu hiện tại?')) { await deleteGoal(); setName(''); setAmount(''); remote.refresh() } }
  return <div className="card col" style={{ gap: 14 }}><h3>{remote.data ? 'Mục tiêu hiện tại' : 'Tạo mục tiêu'}</h3><p className="sm mut">Bản thi hỗ trợ một mục tiêu. Mục tiêu là ngữ cảnh; SBF chưa suy ra tiến độ hay ngày hoàn thành.</p><form className="col" style={{ gap: 12 }} onSubmit={submit}><label>Tên mục tiêu<input className="in" required maxLength="80" value={name} onChange={(e) => setName(e.target.value)} /></label><label>Số tiền đích (₫)<input className="in" type="number" min="1" required value={amount} onChange={(e) => setAmount(e.target.value)} /></label><label>Ngày dự kiến<input className="in" type="date" required value={date} onChange={(e) => setDate(e.target.value)} /></label><div className="rs"><button className="btn" disabled={busy}>{remote.data ? 'Lưu thay đổi' : 'Tạo mục tiêu'}</button>{remote.data && <button className="btn s" type="button" onClick={remove}>Xoá mục tiêu</button>}</div></form>{error && <p role="alert">{error}</p>}</div>
}

export function UserReport() {
  const [params] = useSearchParams()
  const id = params.get('tx')
  const remote = useRemote(() => getReport(id), id)
  return <div className="col" style={{ gap: 18 }}><div className="r"><h2>Báo cáo giao dịch</h2><Link to="/user/lich-su">‹ Về lịch sử</Link></div>{!id ? <p className="card">Chọn một giao dịch trong Lịch sử để xem báo cáo.</p> : <><State loading={remote.loading} error={remote.error} />{remote.data && <ReportFrame report={remote.data} />}</>}</div>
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
  return <div className="col" style={{ gap: 18 }}><h2>Thử khoản chi/thu</h2><form className="card col" onSubmit={submit} style={{ gap: 14, maxWidth: 600 }}><label>Loại<select className="in" value={direction} onChange={(e) => setDirection(e.target.value)}><option value="out">Khoản chi</option><option value="in">Khoản thu</option></select></label><label>Số tiền (₫)<input className="in" type="number" min="1" required value={amount} onChange={(e) => setAmount(e.target.value)} /></label><label>Ngày dự kiến<input className="in" type="date" required value={date} onChange={(e) => setDate(e.target.value)} /></label><button className="btn" disabled={busy}>{busy ? 'Đang phân tích…' : 'Xem tác động'}</button><p className="sm mut">Kịch bản này không được ghi vào lịch sử thật.</p>{error && <p role="alert">{error}</p>}</form></div>
}

export function UserTryResult({ result }) {
  return <div className="col" style={{ gap: 18 }}><div className="r"><h2>Kết quả dự tính</h2><Link to="/user/thu-khoan">‹ Thử lại</Link></div>{result ? <ReportFrame report={result} /> : <p className="card">Kịch bản chỉ giữ trong lần xem này. Hãy nhập lại để phân tích.</p>}</div>
}

function ScenarioResult() {
  const location = useLocation()
  return <UserTryResult result={location.state?.result} />
}

export function UserSettings() {
  const [message, setMessage] = useState('')
  async function erase() { if (!window.confirm('Xoá toàn bộ giao dịch và mục tiêu? Hành động này không thể hoàn tác.')) return; try { await deleteMyData(); setMessage('Đã xoá dữ liệu.'); } catch (err) { setMessage(messageOf(err)) } }
  return <div className="col" style={{ gap: 18 }}><h2>Cài đặt</h2><div className="card"><h3>Dữ liệu cá nhân</h3><p>Tài khoản: {getSession()?.name}. Bản thi lưu giao dịch chuẩn hoá và một mục tiêu; không lưu OTP hay mật khẩu ngân hàng.</p><button className="btn s" onClick={erase}>Xoá dữ liệu của tôi</button>{message && <p role="status">{message}</p>}</div></div>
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
