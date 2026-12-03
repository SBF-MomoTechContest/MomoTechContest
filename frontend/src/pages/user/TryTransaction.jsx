import { useNavigate } from 'react-router-dom'
import TryForm from '../../components/TryForm.jsx'
import useUserData from '../../hooks/useUserData.js'
import { addDaysISO, todayISO } from '../../utils/voice.js'

// Thử khoản chi/thu — nhập. Bấm "Xem tác động" sang trang kết quả, các giá trị đi theo đường dẫn (?kind=&amount=&date=&goal=).
// Chỉ thử một khoản; ô thứ 2 và 3 hiện "Sắp ra mắt" (mở hộp thoại thông báo).
export default function TryTransaction() {
  const navigate = useNavigate()
  const [goals] = useUserData('goals')
  const active = goals.filter((g) => !g.paused)
  const pri = active.find((g) => g.priority) || active[0]
  const options = active.length ? active : []

  return (
    <>
      <div>
        <h2>Thử khoản chi/thu</h2>
      </div>
      <div className="g" style={{ gridTemplateColumns: '420px 1fr', alignItems: 'start' }}>
        <div className="card col" style={{ gap: '16px' }}>
          <TryForm
            initial={{ kind: 'out', amount: 2000000, date: addDaysISO(todayISO(), 8), goalId: pri?.id || '' }}
            goals={options}
            onSubmit={({ kind, amount, date, goalId }) =>
              navigate(`/user/thu-khoan/ket-qua?kind=${kind}&amount=${amount}&date=${date}&goal=${goalId}`)
            }
            footnote="Đây chỉ là kịch bản thử, sẽ không được ghi vào lịch sử giao dịch của bạn."
          >
            <div className="card f r" style={{ borderStyle: 'dashed', padding: '14px 16px' }}>
              <span>+ Thêm khoản thứ 2</span>
              <span className="chip">Sắp ra mắt</span>
            </div>
            <div className="card f r" style={{ borderStyle: 'dashed', padding: '14px 16px' }}>
              <span>+ Thêm khoản thứ 3</span>
              <span className="chip">Sắp ra mắt</span>
            </div>
          </TryForm>
        </div>
        <div className="card f col" style={{ alignItems: 'center', textAlign: 'center', padding: '80px 40px' }}>
          <div className="ph" style={{ width: '120px', height: '120px' }}>Hình minh hoạ</div>
          <h3>Thử một khoản chi hoặc thu xem sao</h3>
          <p className="mut" style={{ maxWidth: '420px' }}>Nhập số tiền và ngày dự kiến, SBF sẽ so sánh kế hoạch của bạn khi có và không có khoản này.</p>
        </div>
      </div>
    </>
  )
}
