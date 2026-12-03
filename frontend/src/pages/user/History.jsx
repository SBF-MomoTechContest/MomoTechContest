import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import useConnection from '../../hooks/useConnection.js'
import useUserData from '../../hooks/useUserData.js'
import { buildTransactions } from '../../mocks/transactionsMock.js'
import { fmtMoney } from '../../utils/voice.js'

// Lịch sử giao dịch: lọc theo loại và số tiền, bấm dòng để xem báo cáo, "Xác nhận" cho giao dịch chưa rõ,
// và thêm giao dịch tiền mặt (tự nhập). Giao dịch chỉ hiện số tiền và thời gian, không nêu ngân hàng/ví.
const TYPES = [
  ['all', 'Tất cả'],
  ['in', 'Tiền vào'],
  ['out', 'Tiền ra'],
  ['pending', 'Cần xác nhận'],
]

export default function History() {
  const navigate = useNavigate()
  const [connection, , hasData] = useConnection()
  const [tx, setTx] = useUserData('txState')
  const [type, setType] = useState('all')
  const [q, setQ] = useState('')
  const [adding, setAdding] = useState(false)
  const [form, setForm] = useState({ kind: 'out', amount: '' })
  const [error, setError] = useState('')

  const all = hasData ? buildTransactions(tx) : buildTransactions({ extra: tx.extra })
  const pendingCount = all.filter((t) => t.pending).length
  const digits = q.replace(/\D/g, '')
  const shown = all.filter(
    (t) =>
      (type === 'all' || (type === 'in' && t.amount > 0) || (type === 'out' && t.amount < 0) || (type === 'pending' && t.pending)) &&
      (!digits || String(Math.abs(t.amount)).includes(digits)),
  )
  const groups = shown.reduce((acc, t) => {
    ;(acc[t.day] = acc[t.day] || []).push(t)
    return acc
  }, {})
  const income = all.filter((t) => t.amount > 0).reduce((s, t) => s + t.amount, 0)
  const spent = all.filter((t) => t.amount < 0).reduce((s, t) => s - t.amount, 0)

  function addCash(e) {
    e.preventDefault()
    const amount = Math.round(Number(form.amount))
    if (!amount || amount < 1 || amount > 1e9) return setError('Bạn nhập số tiền từ 1 đến 1.000.000.000 ₫ nhé.')
    const now = new Date()
    const time = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
    setTx({ ...tx, extra: [{ id: `x${Date.now()}`, kind: form.kind, amount, time }, ...(tx.extra || [])] })
    setForm({ kind: 'out', amount: '' })
    setError('')
    setAdding(false)
  }

  return (
    <>
      <div className="r">
        <div>
          <h2>Lịch sử giao dịch</h2>
        </div>
        <button type="button" className="btn s" onClick={() => setAdding((a) => !a)}>+ Thêm giao dịch tiền mặt</button>
      </div>
      {adding && (
        <form className="card col" style={{ gap: 12 }} onSubmit={addCash} noValidate>
          <h4>Thêm giao dịch tiền mặt</h4>
          <p className="sm mut">SBF không thấy được tiền mặt, nên bạn có thể tự nhập để kế hoạch đầy đủ hơn.</p>
          <div className="rs">
            <div className="seg" style={{ width: 240 }}>
              <button type="button" className={form.kind === 'out' ? 'on' : ''} onClick={() => setForm({ ...form, kind: 'out' })}>Tiền ra</button>
              <button type="button" className={form.kind === 'in' ? 'on' : ''} onClick={() => setForm({ ...form, kind: 'in' })}>Tiền vào</button>
            </div>
            <div className="in" style={{ width: 220 }}><input type="number" min="1" placeholder="Số tiền (₫)" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} aria-label="Số tiền" /></div>
            <button type="submit" className="btn">Thêm</button>
            <button type="button" className="btn t" onClick={() => setAdding(false)}>Huỷ</button>
          </div>
          {error && <p className="sm" style={{ color: 'var(--red2)' }}><b>{error}</b></p>}
        </form>
      )}
      <div className="g g21" style={{ alignItems: 'start' }}>
        <div className="card">
          <div className="rs" style={{ marginBottom: '12px' }}>
            <div className="in" style={{ flex: '2' }}>
              <input placeholder="Tìm theo số tiền" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Tìm theo số tiền" />
            </div>
            <div className="seg" style={{ flex: '3' }}>
              {TYPES.map(([id, label]) => (
                <button key={id} type="button" className={type === id ? 'on' : ''} onClick={() => setType(id)}>
                  {label}
                  {id === 'pending' ? ` (${pendingCount})` : ''}
                </button>
              ))}
            </div>
          </div>

          {!shown.length && (
            <div className="card f" style={{ textAlign: 'center', margin: '12px 0' }}>
              {all.length ? (
                <>
                  <p className="mut">Không có giao dịch phù hợp.</p>
                  <button type="button" className="linkbtn" onClick={() => { setType('all'); setQ('') }}>Xoá bộ lọc</button>
                </>
              ) : connection.status === 'waiting' ? (
                <p className="mut">Đã kết nối, SBF đang chờ giao dịch đầu tiên của bạn…</p>
              ) : (
                <>
                  <p className="mut">Bạn chưa có giao dịch nào. Kết nối ứng dụng để SBF bắt đầu nhận thông báo giao dịch.</p>
                  <button type="button" className="btn s sm2" style={{ marginTop: 8 }} onClick={() => navigate('/user/bat-dau/2')}>Kết nối ứng dụng</button>
                </>
              )}
            </div>
          )}

          {Object.entries(groups).map(([day, list]) => (
            <div key={day}>
              <div className="vn" style={{ marginTop: '12px' }}>{day}</div>
              {list.map((t) => (
                <div className="row" key={t.id}>
                  <div className="i">
                    <b>{t.amount > 0 ? 'Khoản thu' : 'Khoản chi'}</b>
                    <small>{t.pending ? `${t.time} · SBF cần bạn xác nhận số tiền và chiều giao dịch` : t.time}</small>
                  </div>
                  {t.impact && <span className="chip neg">Ảnh hưởng kế hoạch</span>}
                  {t.analyzed && <span className="chip">Đã phân tích</span>}
                  {t.manual && <span className="chip">Bạn tự nhập</span>}
                  {t.pending && <span className="chip k">Cần xác nhận</span>}
                  <span className={`amt ${t.amount > 0 ? 'pos' : t.impact ? 'neg' : ''}`}>{t.amount > 0 ? '+' : '−'}{fmtMoney(Math.abs(t.amount))}</span>
                  {t.pending ? <span className="btn s sm2">Xác nhận</span> : t.manual ? null : <span>›</span>}
                </div>
              ))}
            </div>
          ))}
        </div>
        <div className="col">
          <div className="card f">
            <span className="eb">Đã ghi nhận</span>
            <div className="row">
              <div className="i">Tiền vào</div>
              <b>+{fmtMoney(income)}</b>
            </div>
            <div className="row">
              <div className="i">Tiền ra</div>
              <b>−{fmtMoney(spent)}</b>
            </div>
            <div className="row">
              <div className="i">Cần xác nhận</div>
              <b>{pendingCount} giao dịch</b>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
