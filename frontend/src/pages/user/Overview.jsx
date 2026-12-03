import { useNavigate } from 'react-router-dom'
import useConnection from '../../hooks/useConnection.js'
import useUserData from '../../hooks/useUserData.js'
import { BASELINE_SHIFT_DAYS, delayRange } from '../../mocks/scenarioMock.js'
import { buildTransactions } from '../../mocks/transactionsMock.js'
import { addDaysISO, fmtMoney, monthPart, todayISO, voice } from '../../utils/voice.js'

// Tổng quan: thay đổi đáng chú ý nhất, tiền dự kiến còn lại, mục tiêu (từ dữ liệu người dùng) và giao dịch gần đây.
// Phần cảnh báo/số liệu hiện là dữ liệu mẫu, xuất hiện sau khi SBF "nhận" giao dịch (mô phỏng kết nối).
const pct = (g) => Math.min(100, Math.round((g.saved / g.target) * 100))
const daysBetween = (a, b) => Math.round((new Date(`${b}T12:00:00`) - new Date(`${a}T12:00:00`)) / 864e5)
const SAMPLE = delayRange(3000000)

export default function Overview() {
  const navigate = useNavigate()
  const [connection, , hasData] = useConnection()
  const [goals] = useUserData('goals')
  const [profile] = useUserData('profile')
  const [tx, setTx] = useUserData('txState')
  const v = voice(profile)

  const active = goals.filter((g) => !g.paused)
  const priority = active.find((g) => g.priority)
  const transactions = (hasData ? buildTransactions(tx) : []).slice(0, 3)
  const left = priority ? daysBetween(todayISO(), addDaysISO(priority.date, BASELINE_SHIFT_DAYS)) : 0
  const alertOn = hasData && !tx.dismissedAlert

  return (
    <>
      <div className="r">
        <div>
          <h2>Tổng quan</h2>
          <p className="sm mut">
            {v.call ? `${v.call} đây là tình hình của ${v.you} hôm nay. ` : ''}Cập nhật lúc 14:40
          </p>
        </div>
        <button type="button" className="btn" onClick={() => navigate('/user/thu-khoan')}>+ Thử khoản chi/thu</button>
      </div>

      {!hasData && (
        <div className="card f col" style={{ alignItems: 'center', textAlign: 'center', padding: '40px 32px' }}>
          <h3>{connection.status === 'waiting' ? 'SBF đang chờ giao dịch đầu tiên của bạn' : 'SBF chưa có giao dịch nào của bạn'}</h3>
          <p className="mut" style={{ maxWidth: 520 }}>
            {connection.status === 'waiting'
              ? 'Bạn đã kết nối xong. Khi có thông báo giao dịch đầu tiên, SBF sẽ tự cập nhật tại đây.'
              : 'Kết nối ứng dụng để SBF bắt đầu nhận thông báo giao dịch và giúp bạn hiểu từng khoản chi.'}
          </p>
          {connection.status !== 'waiting' && <button type="button" className="btn" onClick={() => navigate('/user/bat-dau/2')}>Kết nối ứng dụng</button>}
        </div>
      )}

      {hasData && (
        <div className="g g21">
          {alertOn ? (
            <div className="card col hero" style={{ gap: '14px' }}>
              <div className="r">
                <span className="eb">Thay đổi đáng chú ý nhất</span>
                <span className="chip">Hôm nay</span>
              </div>
              <h3 style={{ fontSize: '28px' }}>
                {priority ? (
                  <>
                    {v.tone === 'warm' ? 'Ôi không, k' : 'K'}hoản chi 3.000.000 ₫ có thể làm mục tiêu {priority.name} chậm{' '}
                    <span className="neg">khoảng từ {SAMPLE.low} đến {SAMPLE.high} ngày</span>
                  </>
                ) : (
                  <>
                    Khoản chi 3.000.000 ₫ có thể làm số tiền vào chưa bù được số tiền đã chi trong{' '}
                    <span className="neg">khoảng từ 12 đến 18 ngày</span>
                  </>
                )}
              </h3>
              <p className="mut">Khoản này cao hơn mức {v.you} thường chi, nhưng {v.you} vẫn có cách để điều chỉnh.</p>
              <div className="rs">
                <button type="button" className="btn" onClick={() => navigate('/user/lich-su/bao-cao')}>Xem báo cáo</button>
                <button type="button" className="btn s" onClick={() => setTx({ ...tx, dismissedAlert: true })}>Bỏ qua</button>
              </div>
            </div>
          ) : (
            <div className="card col" style={{ gap: '8px' }}>
              <span className="eb">Thay đổi đáng chú ý nhất</span>
              <h4>Bạn đã bỏ qua cảnh báo hôm nay</h4>
              <p className="sm mut">SBF vẫn giữ khoản chi này trong Lịch sử để bạn xem lại bất cứ lúc nào.</p>
              <div className="rs">
                <button type="button" className="btn s sm2" onClick={() => setTx({ ...tx, dismissedAlert: false })}>Xem lại cảnh báo</button>
              </div>
            </div>
          )}
          <div className="card col">
            <span className="eb">
              Tiền dự kiến còn lại{' '}
              <span className="info">
                <span className="iq">i</span>
                <span className="tip">
                  <b>Tiền dự kiến còn lại</b>
                  {' '}là số tiền SBF ước tính bạn còn dùng được đến kỳ thu nhập tiếp theo, tính từ thu và chi đã ghi nhận, sau khi trừ các khoản chi định kỳ sắp đến hạn.
                  <br />
                  <b>Không phải số dư tài khoản.</b>
                </span>
              </span>
            </span>
            <div className="num m" style={{ marginTop: '6px' }}>Từ 4,2 đến 5,0 triệu ₫</div>
            <p className="sm mut">Số tiền bạn có thể dùng đến kỳ thu nhập tiếp theo.</p>
          </div>
        </div>
      )}

      <div className="g g2">
        <div className="card">
          <div className="r">
            <h3>Mục tiêu của bạn</h3>
            <button type="button" className="btn t" onClick={() => navigate('/user/ke-hoach')}>Xem kế hoạch</button>
          </div>
          {goals.length === 0 && (
            <div className="col" style={{ marginTop: 8 }}>
              <h4>Bạn chưa đặt mục tiêu nào</h4>
              <p className="sm mut">Khi có mục tiêu, SBF sẽ cho bạn biết mỗi khoản chi làm thời gian đạt mục tiêu thay đổi thế nào.</p>
              <button type="button" className="btn s sm2" style={{ alignSelf: 'flex-start' }} onClick={() => navigate('/user/tinh-huong/f2b')}>Thêm mục tiêu</button>
            </div>
          )}
          {goals.map((g) => (
            <div className="row" style={{ display: 'block' }} key={g.id}>
              <div className="r">
                <div>
                  <b>{g.name}</b> {g === priority && <span className="chip">Ưu tiên</span>} {g.paused && <span className="chip">Đang tạm dừng</span>}
                  <div className="sm mut">{fmtMoney(g.saved)} / {fmtMoney(g.target)}</div>
                </div>
                <b style={{ fontSize: '20px' }}>{pct(g)}%</b>
              </div>
              <div className="bar" style={{ margin: '8px 0' }}>
                <i style={{ width: `${pct(g)}%` }}></i>
              </div>
              {g === priority && (
                <div className="card f" style={{ padding: '14px 16px' }}>
                  <p className="sm">
                    {left > 0 ? (
                      <>
                        Với tiến độ hiện tại, khoảng từ <b>{Math.max(1, left - 2)} đến {left + 2} ngày</b> nữa {v.you} có thể đạt mục tiêu {g.name}{' '}
                        <span className="mut">({monthPart(addDaysISO(g.date, BASELINE_SHIFT_DAYS))}, thay vì {monthPart(g.date)}).</span>
                      </>
                    ) : (
                      <>Mục tiêu {g.name} đã tới hạn. {v.you[0].toUpperCase() + v.you.slice(1)} có thể đổi ngày mong muốn trong Kế hoạch.</>
                    )}
                  </p>
                </div>
              )}
            </div>
          ))}
        </div>
        <div className="card">
          <div className="r">
            <h3>Giao dịch gần đây</h3>
            <button type="button" className="btn t" onClick={() => navigate('/user/lich-su')}>Xem tất cả</button>
          </div>
          {!transactions.length && <p className="sm mut" style={{ marginTop: 8 }}>Chưa có giao dịch nào. Khi SBF nhận được thông báo, giao dịch sẽ hiện ở đây.</p>}
          {transactions.map((t) => (
            <div className="row" key={t.id}>
              <div className="i">
                <b>{t.amount > 0 ? 'Khoản thu' : 'Khoản chi'}</b>
                <small>{t.day.startsWith('Hôm nay') ? 'Hôm nay' : t.day.startsWith('Hôm qua') ? 'Hôm qua' : t.day}</small>
              </div>
              {t.impact && <span className="chip neg">Ảnh hưởng kế hoạch</span>}
              {t.pending && <span className="chip k">Cần xác nhận</span>}
              {t.analyzed && <span className="chip">Đã phân tích</span>}
              <span className={`amt ${t.amount > 0 ? 'pos' : t.impact ? 'neg' : ''}`}>{t.amount > 0 ? '+' : '−'}{fmtMoney(Math.abs(t.amount))}</span>
            </div>
          ))}
        </div>
      </div>
    </>
  )
}
