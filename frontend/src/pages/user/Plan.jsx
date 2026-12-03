import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import useUserData from '../../hooks/useUserData.js'
import { BASELINE_SHIFT_DAYS, delayRange } from '../../mocks/scenarioMock.js'
import { addDaysISO, fmtDM, fmtMoney, monthPart } from '../../utils/voice.js'

// Kế hoạch — mục tiêu lấy từ dữ liệu người dùng (useUserData('goals')); thêm/sửa ở hộp thoại /user/tinh-huong/f2b.
// Chỉ mục tiêu ưu tiên có "dự kiến"; các mục tiêu khác chỉ hiện tiến độ. Phần dự kiến và gợi ý đang là dữ liệu mẫu.
const pct = (g) => Math.min(100, Math.round((g.saved / g.target) * 100))
const SAMPLE_DELAY = delayRange(3000000)

export default function Plan() {
  const navigate = useNavigate()
  const [goals, setGoals] = useUserData('goals')
  const [armedDelete, setArmedDelete] = useState(null)

  const priority = goals.find((g) => g.priority && !g.paused)
  const others = goals.filter((g) => g !== priority)
  const edit = (g) => navigate(`/user/tinh-huong/f2b?goal=${g.id}`)
  const togglePause = (g) =>
    setGoals((list) => list.map((x) => (x.id === g.id ? { ...x, paused: !x.paused, priority: x.paused ? x.priority : false } : x)))
  const makePriority = (g) => setGoals((list) => list.map((x) => ({ ...x, priority: x.id === g.id, paused: x.id === g.id ? false : x.paused })))
  const remove = (g) => {
    if (armedDelete !== g.id) return setArmedDelete(g.id)
    setGoals((list) => list.filter((x) => x.id !== g.id))
    setArmedDelete(null)
  }

  return (
    <>
      <div className="r">
        <h2>Kế hoạch</h2>
        <button type="button" className="btn" onClick={() => navigate('/user/tinh-huong/f2b')}>+ Thêm mục tiêu</button>
      </div>

      {priority ? (
        <div className="card col" style={{ gap: '16px' }}>
          <div className="r">
            <span className="eb">Mục tiêu ưu tiên</span>
            <div className="rs">
              <button type="button" className="btn s" onClick={() => edit(priority)}>Sửa</button>
              <button type="button" className="btn s" onClick={() => togglePause(priority)}>Tạm dừng</button>
            </div>
          </div>
          <div className="r">
            <h3 style={{ fontSize: '32px' }}>{priority.name}</h3>
            <span>
              <span className="chip">Độ chắc chắn: Trung bình</span>{' '}
              <span className="info">
                <span className="iq">i</span>
                <span className="tip">Mức tin cậy của ước lượng, tuỳ lượng dữ liệu SBF có về bạn.</span>
              </span>
            </span>
          </div>
          <div className="r">
            <div className="num">
              {fmtMoney(priority.saved)} <span className="sm mut" style={{ fontWeight: '400' }}>/ {fmtMoney(priority.target)}</span>{' '}
              <span className="info">
                <span className="iq">i</span>
                <span className="tip">Số tiền đã để dành do bạn tự nhập.</span>
              </span>
            </div>
            <b style={{ fontSize: '24px' }}>{pct(priority)}%</b>
          </div>
          <div className="bar">
            <i style={{ width: `${pct(priority)}%` }}></i>
          </div>
          <div className="g g3">
            <div className="card f">
              <span className="sm mut">Bạn muốn đạt</span>
              <div className="num m" title={fmtDM(priority.date)}>{monthPart(priority.date)}</div>
            </div>
            <div className="card f">
              <span className="sm mut">SBF dự kiến hiện tại</span>
              <div className="num m rd" title={fmtDM(addDaysISO(priority.date, BASELINE_SHIFT_DAYS))}>{monthPart(addDaysISO(priority.date, BASELINE_SHIFT_DAYS))}</div>
            </div>
            <div className="card f">
              <span className="sm mut">Thay đổi</span>
              <div className="num m rd">Chậm khoảng từ {SAMPLE_DELAY.low} đến {SAMPLE_DELAY.high} ngày</div>
              <span className="sm mut">So với dự kiến trước khi bạn chi 3.000.000 ₫ vào ngày 12/05.</span>
            </div>
          </div>
        </div>
      ) : (
        <div className="card f col" style={{ alignItems: 'center', textAlign: 'center', padding: '48px 32px' }}>
          <h3>{goals.length ? 'Bạn chưa chọn mục tiêu ưu tiên' : 'Bạn chưa đặt mục tiêu nào'}</h3>
          <p className="mut" style={{ maxWidth: 460 }}>
            {goals.length
              ? 'Chọn một mục tiêu làm ưu tiên để SBF cho bạn biết mỗi khoản chi làm thời gian đạt mục tiêu thay đổi thế nào.'
              : 'Khi có mục tiêu, SBF sẽ cho bạn biết mỗi khoản chi làm thời gian đạt mục tiêu thay đổi thế nào.'}
          </p>
          {!goals.length && <button type="button" className="btn" onClick={() => navigate('/user/tinh-huong/f2b')}>Thêm mục tiêu đầu tiên</button>}
        </div>
      )}

      <div className="g g2">
        <div className="card col">
          <h3>Gợi ý điều chỉnh</h3>
          <div className="card f col">
            <div className="vn neg">
              Khi chi vượt dự kiến{' '}
              <span className="info">
                <span className="iq">i</span>
                <span className="tip">So với mức chi thường ngày SBF quan sát được ở bạn.</span>
              </span>
            </div>
            <p>Giảm khoảng 400.000 ₫ chi tiêu không bắt buộc trong 2 tháng tới để sớm trở lại kế hoạch ban đầu.</p>
          </div>
          <div className="card f col">
            <div className="vn pos">
              Khi chi thấp hơn dự kiến{' '}
              <span className="info">
                <span className="iq">i</span>
                <span className="tip">So với mức chi thường ngày SBF quan sát được ở bạn.</span>
              </span>
            </div>
            <p>Tuần này bạn chi ít hơn dự kiến khoảng 400.000 ₫, nên mục tiêu có thể đến sớm hơn từ 2 đến 3 ngày.</p>
          </div>
          <button type="button" className="btn s" onClick={() => navigate('/user/ke-hoach/goi-y')}>Xem thêm gợi ý ›</button>
        </div>
        <div className="card">
          <h3>Biến động gần đây</h3>
          <div className="row">
            <div className="i">
              <b>Khoản chi ngoài dự kiến</b>
              <small>12/05 · 3.000.000 ₫</small>
            </div>
            <span className="chip neg">Chậm khoảng từ 10 đến 15 ngày</span>
            <span className="sm">›</span>
          </div>
          <div className="row">
            <div className="i">
              <b>Tăng phần để dành</b>
              <small>28/04 · +500.000 ₫</small>
            </div>
            <span className="chip pos">Sớm hơn từ 3 đến 5 ngày</span>
            <span className="sm">›</span>
          </div>
          <div className="row">
            <div className="i">
              <b>Khoản chi phát sinh</b>
              <small>12/04 · 1.200.000 ₫</small>
            </div>
            <span className="chip neg">Chậm khoảng từ 4 đến 6 ngày</span>
            <span className="sm">›</span>
          </div>
        </div>
      </div>

      {others.length > 0 && (
        <div className="card">
          <h3>Mục tiêu khác</h3>
          {others.map((g) => (
            <div className="row" key={g.id}>
              <div className="i">
                <b>{g.name}</b> <span className="chip">{g.paused ? 'Đang tạm dừng' : 'Chưa ưu tiên'}</span>
                <small>{fmtMoney(g.saved)} / {fmtMoney(g.target)} · mong muốn {monthPart(g.date)}</small>
                <div className="bar" style={{ marginTop: '8px' }}>
                  <i style={{ width: `${pct(g)}%` }}></i>
                </div>
              </div>
              <button type="button" className="btn s" onClick={() => makePriority(g)}>Đặt ưu tiên</button>
              <button type="button" className="btn s" onClick={() => edit(g)}>Sửa</button>
              <button type="button" className="btn s" onClick={() => togglePause(g)}>{g.paused ? 'Tiếp tục' : 'Tạm dừng'}</button>
              <button type="button" className="btn t" onClick={() => remove(g)} style={{ color: 'var(--red2)' }}>{armedDelete === g.id ? 'Bấm lần nữa để xoá' : 'Xoá'}</button>
            </div>
          ))}
        </div>
      )}
    </>
  )
}
