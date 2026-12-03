import { useState } from 'react'
import { fmtMoney, todayISO } from '../utils/voice.js'

const CHIPS = [
  [500000, '500 nghìn'],
  [1000000, '1 triệu'],
  [3000000, '3 triệu'],
  [5000000, '5 triệu'],
]

// Form "Thử khoản chi/thu": chọn chi/thu, số tiền (có chip gợi ý), ngày dự kiến, mục tiêu để so sánh.
// Dùng ở trang nhập và cả cột trái của trang kết quả (đổi `key` để làm mới khi tham số thay đổi).
export default function TryForm({ initial, goals, onSubmit, submitLabel = 'Xem tác động', chips = true, children, footnote }) {
  const [kind, setKind] = useState(initial.kind)
  const [amount, setAmount] = useState(String(initial.amount || ''))
  const [date, setDate] = useState(initial.date)
  const [goalId, setGoalId] = useState(initial.goalId || '')
  const [error, setError] = useState('')

  function submit(e) {
    e.preventDefault()
    const a = Math.round(Number(amount))
    if (!a || a < 1 || a > 1e9 || !date || date < todayISO()) {
      setError('Bạn nhập số tiền từ 1 đến 1.000.000.000 ₫ và chọn ngày từ hôm nay trở đi nhé.')
      return
    }
    setError('')
    onSubmit({ kind, amount: a, date, goalId })
  }

  const out = kind === 'out'
  return (
    <form className="col" style={{ gap: '16px' }} onSubmit={submit} noValidate>
      <div className="seg">
        <button type="button" className={out ? 'on' : ''} onClick={() => setKind('out')}>Khoản chi</button>
        <button type="button" className={!out ? 'on' : ''} onClick={() => setKind('in')}>Khoản thu</button>
      </div>
      <div>
        <label className="l" htmlFor="tamount">Số tiền (₫)</label>
        <div className="in e">
          <input id="tamount" type="number" inputMode="numeric" min="1" placeholder="Ví dụ: 2000000" value={amount} onChange={(e) => setAmount(e.target.value)} />
        </div>
        {Number(amount) > 0 && <p className="sm mut" style={{ marginTop: 4 }}>{fmtMoney(Number(amount))}</p>}
        {chips && (
          <div className="rs" style={{ marginTop: '8px' }}>
            {CHIPS.map(([v, label]) => (
              <button key={v} type="button" className={`chip${Number(amount) === v ? ' k' : ''}`} onClick={() => setAmount(String(v))}>{label}</button>
            ))}
          </div>
        )}
      </div>
      <div>
        <label className="l" htmlFor="tdate">Thời điểm dự kiến</label>
        <div className="in">
          <input id="tdate" type="date" min={todayISO()} value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
      </div>
      <div>
        <label className="l" htmlFor="tgoal">So sánh với mục tiêu</label>
        <div className="in">
          <select id="tgoal" value={goalId} onChange={(e) => setGoalId(e.target.value)}>
            {goals.map((g) => (
              <option key={g.id} value={g.id}>{g.name}{g.priority ? ' (ưu tiên)' : ''}</option>
            ))}
            <option value="">Không so với mục tiêu nào</option>
          </select>
        </div>
      </div>
      {children}
      {error && <p className="sm" style={{ color: 'var(--red2)' }}><b>{error}</b></p>}
      <button type="submit" className="btn w">{submitLabel}</button>
      {footnote && <p className="sm mut">{footnote}</p>}
    </form>
  )
}
