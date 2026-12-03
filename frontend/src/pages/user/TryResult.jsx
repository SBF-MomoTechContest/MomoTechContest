import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import TryForm from '../../components/TryForm.jsx'
import useUserData from '../../hooks/useUserData.js'
import { evaluateScenario, scenarioOptions } from '../../services/scenarioService.js'
import { moodFor } from '../../utils/mood.js'
import { addDaysISO, fmtDM, fmtMoney, monthPart, todayISO } from '../../utils/voice.js'

// Thử khoản chi/thu — kết quả. Tham số lấy từ đường dẫn: ?kind=out|in&amount=&date=&goal=<id>&plan=cut
// Kết quả tính qua services/scenarioService.js (hiện là mô phỏng; khi nối BE sẽ là model thật, cùng hình dạng dữ liệu).
const range = (r) => (r.low === r.high ? `${r.low}` : `từ ${r.low} đến ${r.high}`)
const mil = (n) => (n / 1e6).toLocaleString('vi-VN', { maximumFractionDigits: 1 })
const Info = ({ children }) => (
  <span className="info">
    <span className="iq">i</span>
    <span className="tip">{children}</span>
  </span>
)

export default function TryResult() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const [goals] = useUserData('goals')
  const [profile] = useUserData('profile')

  const kind = params.get('kind') === 'in' ? 'in' : 'out'
  const amount = Math.round(Number(params.get('amount')))
  const date = params.get('date') || ''
  const plan = params.get('plan')
  const goal = goals.find((g) => g.id === params.get('goal') && !g.paused) || null
  const valid = amount >= 1 && amount <= 1e9 && date >= todayISO()
  const [tries, setTries] = useState(0)
  // Mỗi bộ tham số có một "khoá"; chưa có kết quả khớp khoá = đang tính.
  const key = `${kind}|${amount}|${date}|${goal?.id}|${tries}`
  const [res, setRes] = useState({ key: '', data: null, error: false })
  const state = { loading: valid && res.key !== key, data: res.key === key ? res.data : null, error: res.key === key && res.error }

  useEffect(() => {
    if (!valid) return undefined
    let cancelled = false
    evaluateScenario({ kind, amount, date, goal, tone: profile.tone })
      .then((data) => !cancelled && setRes({ key, data, error: false }))
      .catch(() => !cancelled && setRes({ key, data: null, error: true }))
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, valid])

  const go = (patch) => {
    const q = new URLSearchParams({ kind, amount: String(amount), date, goal: goal?.id || '', ...patch })
    ;[...q.keys()].forEach((k) => q.get(k) === '' && q.delete(k))
    navigate(`/user/thu-khoan/ket-qua?${q.toString()}`)
  }

  const formEl = (
    <div className="card col" style={{ gap: '14px' }}>
      <TryForm
        key={`${kind}${amount}${date}${goal?.id}`}
        initial={{ kind, amount: amount || '', date: date || addDaysISO(todayISO(), 8), goalId: goal?.id || '' }}
        goals={goals.filter((g) => !g.paused)}
        chips={false}
        submitLabel="Cập nhật kết quả"
        onSubmit={(v) => navigate(`/user/thu-khoan/ket-qua?kind=${v.kind}&amount=${v.amount}&date=${v.date}&goal=${v.goalId}`)}
      />
    </div>
  )
  const head = (
    <div className="r">
      <h2>Thử khoản chi/thu</h2>
      <span className="chip">Kịch bản giả định</span>
    </div>
  )
  const layout = (right) => (
    <>
      {head}
      <div className="g" style={{ gridTemplateColumns: '340px 1fr', alignItems: 'start' }}>
        {formEl}
        {right}
      </div>
    </>
  )

  if (!valid) {
    return layout(
      <div className="card f col">
        <h3>Chưa có kịch bản để xem</h3>
        <p className="sm" style={{ color: 'var(--red2)' }}><b>Bạn nhập số tiền từ 1 đến 1.000.000.000 ₫ và chọn ngày từ hôm nay trở đi nhé.</b></p>
      </div>,
    )
  }
  if (state.loading) {
    return layout(
      <div className="card col" role="status">
        <div className="sk" style={{ width: '60%' }}></div>
        <div className="g g2"><div className="ph" style={{ height: 90 }}>…</div><div className="ph" style={{ height: 90 }}>…</div></div>
        <div className="sk"></div>
        <p className="sm mut">SBF đang so sánh kế hoạch của bạn khi có và không có khoản này…</p>
      </div>,
    )
  }
  if (state.error || !state.data) {
    return layout(
      <div className="card col">
        <h4>SBF chưa tính được kịch bản này</h4>
        <p className="sm mut">Dữ liệu bạn vừa nhập vẫn còn nguyên. Bạn thử lại sau ít phút nhé.</p>
        <button type="button" className="btn s sm2" style={{ alignSelf: 'flex-start' }} onClick={() => setTries((t) => t + 1)}>Thử lại</button>
      </div>,
    )
  }

  const f = (id) => state.data.sections.find((s) => s.id === id)?.facts
  const out = kind === 'out'
  const impact = f('impact')
  const rec = f('recovery')
  const g = f('goal')
  const unusual = f('unusual')
  const options = out ? scenarioOptions({ amount }) : []
  const cut = out && plan === 'cut' && g
  const delay = g && (cut ? { low: Math.round(g.delay_days_range.low * 0.3), high: Math.round(g.delay_days_range.high * 0.5) } : g.delay_days_range)
  const direction = !g ? null : state.data.direction === 'same' ? 'same' : state.data.direction
  const mood = g ? moodFor({ direction: cut ? (delay.high <= 1 ? 'same' : 'later') : direction, range: delay, goalName: g.name, profile }) : null
  const level = { low: 'Giống thường lệ', medium: 'Hơi khác thường lệ', high: 'Khác khá nhiều' }[unusual.anomaly_level]
  const whenText = `${out ? 'khoản chi' : 'khoản thu'} ${fmtMoney(amount)} vào ${fmtDM(date)}`

  return layout(
    <div className="col" style={{ gap: '24px' }}>
      {g && mood ? (
        <div className={`mood ${mood.kind}`}>
          {mood.lead && <span className="lead">{mood.lead}</span>} {mood.lead ? 'với' : 'Với'} {whenText}, {mood.text}
          {cut && ' (khi bạn giảm chi tiêu không bắt buộc)'}
        </div>
      ) : (
        <div className="mood eq">Với {whenText}, tiền dự kiến còn lại sẽ thay đổi như bên dưới. Thêm mục tiêu để xem thời gian đạt mục tiêu thay đổi thế nào.</div>
      )}
      <div className="g g2">
        <div className="card f col">
          <h3>Giữ nguyên kế hoạch</h3>
          {g && (
            <div>
              <span className="sm mut">{g.name} dự kiến đạt vào</span>
              <div className="num m" title={`Khoảng ${fmtDM(g.date_before)}`}>{monthPart(g.date_before)}</div>
            </div>
          )}
          <div>
            <span className="sm mut">Tiền dự kiến còn lại vào {fmtDM(date)} <Info>Số tiền SBF ước tính bạn còn dùng được đến kỳ thu nhập tiếp theo. Không phải số dư tài khoản.</Info></span>
            <p><b>Từ {mil(impact.buffer_before.low)} đến {mil(impact.buffer_before.high)} triệu ₫</b></p>
          </div>
          <div>
            <span className="sm mut">Thời gian phục hồi <Info>Phục hồi: khi thu–chi trở lại nhịp quen thuộc.</Info></span>
            <p>—</p>
          </div>
        </div>
        <div className="card col selcard">
          <h3>Có {out ? 'khoản chi' : 'khoản thu'} {fmtMoney(amount)}</h3>
          {g && (
            <div>
              <span className="sm mut">{g.name} dự kiến đạt vào</span>
              <div className={`num m ${out ? 'rd' : 'pos'}`} title={`Khoảng ${fmtDM(g.date_after)}`}>{monthPart(g.date_after)}</div>
              <span className={`chip ${out ? 'neg' : 'pos'}`}>{out ? 'Chậm thêm' : 'Sớm hơn'} khoảng {range(g.delay_days_range)} ngày</span>
            </div>
          )}
          <div>
            <span className="sm mut">Tiền dự kiến còn lại vào {fmtDM(date)}</span>
            <p><b className={out ? 'neg' : 'pos'}>Từ {mil(impact.buffer_after.low)} đến {mil(impact.buffer_after.high)} triệu ₫</b></p>
          </div>
          <div>
            <span className="sm mut">Thời gian phục hồi <Info>Phục hồi: khi thu–chi trở lại nhịp quen thuộc.</Info></span>
            <p>{rec?.recovery_weeks_range ? `Khoảng ${range(rec.recovery_weeks_range)} tuần` : 'Không cần, khoản thu chỉ có tác dụng từ ngày bạn nhận tiền'}</p>
          </div>
        </div>
      </div>
      {g && (
        <div className="card">
          <div className="r">
            <h3>Số tiền dành cho {g.name} mỗi tháng</h3>
            <span className="chip">Độ chắc chắn: Trung bình</span>
            <Info>Mức tin cậy của ước lượng, tuỳ lượng dữ liệu SBF có về bạn.</Info>
          </div>
          <div className="rs" style={{ marginTop: 12, gap: 16 }}>
            <span className="mut" style={{ fontSize: 22 }}>{fmtMoney(g.monthly_capacity_before)}</span>
            <span>→</span>
            <b className={out ? 'neg' : 'pos'} style={{ fontSize: 26 }}>{fmtMoney(g.monthly_capacity_after)}</b>
          </div>
        </div>
      )}
      <div className="g g2">
        <div className="card">
          <h3>{out ? 'Khác thói quen ở đâu?' : 'Khoản thu này giúp ích thế nào?'}</h3>
          <p>
            {out
              ? `${level}: ${fmtMoney(amount)} so với mức bạn thường chi (từ ${(unusual.usual_range[0] / 1000).toLocaleString('vi-VN')}.000 đến ${(unusual.usual_range[1] / 1000).toLocaleString('vi-VN')}.000 ₫ mỗi lần).`
              : 'Khoản thu làm số tiền có thể dành cho mục tiêu tăng lên, nên mục tiêu có thể đến sớm hơn.'}
          </p>
        </div>
        <div className="card">
          <h3>{out ? 'Vì sao mục tiêu bị ảnh hưởng?' : 'Vì sao có thay đổi này?'}</h3>
          <p>
            {out
              ? `Trong khoảng ${range(impact.affected_days_range)} ngày tới, số tiền vào có thể chưa bù được số tiền đã chi, trong khi các khoản chi định kỳ vẫn đến hạn. Vì vậy bạn cần thêm thời gian để để dành lại.`
              : 'Khoản thu chỉ có tác dụng từ ngày bạn nhận tiền, nên kết quả tính từ ngày đó.'}
          </p>
        </div>
      </div>
      <div className="card f">
        <p><b>Độ chắc chắn: Trung bình</b> · chưa gồm các tài khoản khác</p>
      </div>
      {out && (
        <div className="card">
          <h3>Bạn có thể cân nhắc</h3>
          <div className="g g2" style={{ marginTop: 8 }}>
            {options.map((o) => (
              <div className="opt" key={o.id}>
                <div style={{ flex: '1' }}>
                  <h4>{o.id === 'defer' ? `${o.title} (khoảng ${fmtDM(o.dateHint)})` : o.title}</h4>
                  <p className="sm mut">
                    {o.id === 'goaldate'
                      ? 'SBF sẽ mở phần sửa mục tiêu kèm ngày gợi ý cho bạn'
                      : o.trimmed
                        ? `Có thể rút độ trễ còn ${range(o.delay)} ngày`
                        : `Chậm khoảng ${range(o.delay)} ngày`}
                  </p>
                </div>
                <button
                  type="button"
                  className="btn s sm2"
                  disabled={o.id === 'goaldate' && !goal}
                  onClick={() => {
                    if (o.id === 'goaldate') navigate(`/user/tinh-huong/f2b?goal=${goal.id}&date=${g ? addDaysISO(goal.date, 12 + Math.round((g.delay_days_range.low + g.delay_days_range.high) / 2)) : ''}`)
                    else if (o.trimmed) go({ plan: 'cut' })
                    else go({ ...Object.fromEntries(Object.entries(o.apply || {}).map(([k, v]) => [k, String(v)])), plan: '' })
                  }}
                >
                  {o.id === 'goaldate' ? 'Chọn' : 'Thử'}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>,
  )
}
