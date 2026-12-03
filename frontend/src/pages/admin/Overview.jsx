import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

// Tổng quan admin: lọc theo khoảng thời gian (số liệu mô phỏng co giãn theo khoảng chọn), xu hướng, nhóm bị ảnh hưởng,
// phân bố thời gian phục hồi và ô đặt câu hỏi để tạo dashboard. Khi nối BE: dùng GET /v1/demo/admin/dashboards/default.
const PERIODS = { 7: 'Tuần', 30: 'Tháng', 90: 'Quý' }
const SCALE = { 7: 0.3, 30: 1, 90: 2.7 }
const SUGGEST = ['Nhóm nào thường mất hơn 2 tháng để phục hồi sau khoản chi lớn?', 'Mức bất thường của người có mục tiêu trong 30 ngày']
const fmt = (n) => Math.round(n).toLocaleString('vi-VN')

// Chia `total` theo tỷ lệ `shares`, phần cuối lấy phần dư để tổng luôn khớp.
function split(total, shares) {
  const out = shares.slice(0, -1).map((s) => Math.round(total * s))
  return [...out, total - out.reduce((a, b) => a + b, 0)]
}

function Info({ children }) {
  return (
    <span className="info">
      <span className="iq">i</span>
      <span className="tip">{children}</span>
    </span>
  )
}

function Row({ label, count, share, red }) {
  return (
    <div className="br">
      <div className="r">
        <span>{label}</span>
        <b className={red ? 'dn' : undefined}>{fmt(count)} người</b>
      </div>
      <div className="bw">
        <div className={`bar${red ? ' m' : ''}`}><i style={{ width: `${Math.round(share * 100)}%` }}></i></div>
        <span>{Math.round(share * 100)}%</span>
      </div>
    </div>
  )
}

export default function Overview() {
  const navigate = useNavigate()
  const [period, setPeriod] = useState(30)
  const [grain, setGrain] = useState('week')
  const [q, setQ] = useState('')

  const k = 0.9 + 0.1 * SCALE[period] // số người đủ điều kiện thay đổi ít hơn số lượt dùng
  const eligible = 18400 * k
  const ratio = eligible / 18400
  const tried = 11200 * ratio
  const withGoal = 12600 * ratio
  const delayed = 3150 * ratio
  const groups = split(Math.round(delayed), [1640 / 3150, 975 / 3150, 535 / 3150])
  const recovered = Math.round(6400 * ratio)
  const rec = split(recovered, [1792 / 6400, 2176 / 6400, 1536 / 6400, 896 / 6400])
  const periodText = `${period} ngày gần nhất`

  return (
    <>
      <div className="r">
        <h2>Tổng quan</h2>
        <div className="in" style={{ width: '220px' }}>
          <select aria-label="Khoảng thời gian" value={period} onChange={(e) => setPeriod(Number(e.target.value))}>
            {Object.keys(PERIODS).map((d) => <option key={d} value={d}>{d} ngày gần nhất</option>)}
          </select>
        </div>
      </div>
      <div className="g g4">
        <div className="card col" style={{ gap: '4px' }}>
          <span className="sm mut">Người dùng đủ điều kiện <Info>Người dùng có đủ lịch sử giao dịch để SBF phân tích.</Info></span>
          <div className="num">{fmt(eligible)} <small>người</small></div>
        </div>
        <div className="card col" style={{ gap: '4px' }}>
          <span className="sm mut">Đã thử khoản chi/thu</span>
          <div className="num">{fmt(tried)} <small>người</small></div>
          <p className="sm"><b>{((tried / eligible) * 100).toFixed(1).replace('.', ',')}%</b> trên tổng {fmt(eligible)} người đủ điều kiện</p>
          <p className="sm up">↑ Tăng so với kỳ trước (56,7%)</p>
        </div>
        <div className="card col hero" style={{ gap: '4px' }}>
          <span className="sm mut">Gặp độ trễ mục tiêu <Info>Mục tiêu dự kiến đạt muộn hơn từ 7 ngày trở lên sau một khoản chi.</Info></span>
          <div className="num">{fmt(delayed)} <small>người</small></div>
          <p className="sm"><b>{((delayed / withGoal) * 100).toFixed(1).replace('.', ',')}%</b> trên tổng {fmt(withGoal)} người có mục tiêu</p>
          <p className="sm dn">↑ Tăng so với kỳ trước (23,2%)</p>
        </div>
        <div className="card col" style={{ gap: '4px' }}>
          <span className="sm mut">Thời gian phục hồi thường gặp <Info>Một nửa số người phục hồi nhanh hơn mức này. Phục hồi là khi thu–chi trở lại nhịp quen thuộc.</Info></span>
          <div className="num">3 <small>tuần</small></div>
          <p className="sm up">↓ Nhanh hơn kỳ trước 2 ngày</p>
        </div>
      </div>
      <div className="g g21">
        <div className="card">
          <div className="r">
            <h3>Xu hướng theo {grain === 'week' ? 'tuần' : 'ngày'}</h3>
            <div className="seg" style={{ width: '200px' }}>
              <button type="button" className={grain === 'week' ? 'on' : ''} onClick={() => setGrain('week')}>Tuần</button>
              <button type="button" className={grain === 'day' ? 'on' : ''} onClick={() => setGrain('day')}>Ngày</button>
            </div>
          </div>
          <div className="lg" style={{ margin: '6px 0' }}>
            <span><i style={{ background: 'var(--navy)' }}></i>Số người thử khoản chi/thu (trục trái)</span>
            <span><i style={{ background: 'var(--red)' }}></i>% người gặp độ trễ (trục phải)</span>
          </div>
          <div className="ph" style={{ height: '240px' }}>Biểu đồ đường theo {grain === 'week' ? 'tuần' : 'ngày'}, {periodText}</div>
        </div>
        <div className="card">
          <h3>Nhóm bị ảnh hưởng</h3>
          <p className="sm mut">{fmt(delayed)} người đang gặp độ trễ, được chia theo mức chậm của mục tiêu.</p>
          <Row label="Chậm từ 7 đến 18 ngày" count={groups[0]} share={groups[0] / Math.round(delayed)} />
          <Row label="Chậm từ 19 đến 30 ngày" count={groups[1]} share={groups[1] / Math.round(delayed)} />
          <Row label="Chậm trên 30 ngày" count={groups[2]} share={groups[2] / Math.round(delayed)} red />
          <button type="button" className="btn t sm2" onClick={() => navigate('/admin/tao-dashboard?q=' + encodeURIComponent('Mức bất thường của người có mục tiêu trong 30 ngày'))}>Xem chi tiết nhóm ›</button>
        </div>
      </div>
      <div className="g g2">
        <div className="card">
          <h3>Thời gian phục hồi</h3>
          <p className="sm mut">{fmt(recovered)} người đã phục hồi sau khi có khoản chi ảnh hưởng đến kế hoạch.</p>
          <Row label="Dưới 2 tuần" count={rec[0]} share={rec[0] / recovered} />
          <Row label="Từ 2 đến 4 tuần" count={rec[1]} share={rec[1] / recovered} />
          <Row label="Từ 4 đến 8 tuần" count={rec[2]} share={rec[2] / recovered} />
          <Row label="Trên 8 tuần" count={rec[3]} share={rec[3] / recovered} red />
        </div>
        <form
          className="card col"
          onSubmit={(e) => {
            e.preventDefault()
            if (q.trim()) navigate('/admin/tao-dashboard?q=' + encodeURIComponent(q.trim()))
          }}
        >
          <h3>Đặt câu hỏi</h3>
          <div className="in" style={{ minHeight: '70px', alignItems: 'flex-start' }}>
            <textarea aria-label="Câu hỏi" placeholder="Ví dụ: Nhóm nào thường mất hơn 2 tháng để phục hồi sau khoản chi lớn?" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <div className="rs">
            {SUGGEST.map((s) => <button key={s} type="button" className="chip" onClick={() => setQ(s)}>{s}</button>)}
          </div>
          <button type="submit" className="btn w" disabled={!q.trim()}>Tạo dashboard từ câu hỏi</button>
        </form>
      </div>
    </>
  )
}
