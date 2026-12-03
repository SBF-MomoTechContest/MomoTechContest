import { Link } from 'react-router-dom'

const steps = [
  { title: 'Hiểu dòng tiền của bạn', text: 'SBF giúp bạn nhìn lại khoản thu, khoản chi và xem một giao dịch khác thường đến đâu so với lịch sử đã ghi nhận.', points: ['Xem nhịp thu chi theo thời gian', 'Đọc báo cáo cho từng giao dịch', 'Thử một khoản mới trước khi quyết định'] },
  { title: 'Bắt đầu từ dữ liệu bạn chọn', text: 'Bạn có thể nhập giao dịch tiền mặt cùng ngày giờ thực tế. Bản thử nghiệm không yêu cầu kết nối ngân hàng, OTP hay mật khẩu.', points: ['Số tiền', 'Khoản thu hoặc khoản chi', 'Thời điểm giao dịch'] },
  { title: 'Đặt mục tiêu nếu bạn muốn', text: 'Một mục tiêu gồm tên, số tiền đích và thời hạn. Bạn có thể bỏ qua rồi thêm sau trong Kế hoạch.', points: ['Không cần mục tiêu để xem lịch sử', 'Có thể sửa hoặc xoá về sau'] },
  { title: 'Sẵn sàng khám phá', text: 'Vào Tổng quan để xem dữ liệu hiện có. Nếu chưa có giao dịch, hãy bắt đầu bằng một khoản tiền mặt.', points: ['Tổng quan từ dữ liệu đã ghi nhận', 'Báo cáo có nêu độ phủ dữ liệu', 'Kịch bản thử không ghi vào lịch sử'] },
]

export default function UserOnboarding({ step }) {
  const item = steps[step]
  const next = step === 3 ? '/user' : `/user/bat-dau/${step + 2}`
  return <div className="user-onboarding"><header><Link to="/user" className="user-onboard-brand">SBF<span>.</span></Link><span>Bắt đầu · {step + 1}/4</span></header><main><div className="user-onboard-copy"><span className="user-eyebrow">ĐỒNG HÀNH CÙNG BẠN</span><h1>{item.title}</h1><p>{item.text}</p><ul>{item.points.map((point) => <li key={point}>{point}</li>)}</ul><div className="user-onboard-actions"><Link className="btn" to={next}>{step === 3 ? 'Vào Tổng quan →' : 'Tiếp tục →'}</Link>{step > 0 && <Link className="btn s" to={`/user/bat-dau/${step}`}>Quay lại</Link>}<Link to="/user">Bỏ qua</Link></div></div><div className="user-onboard-visual" aria-hidden="true"><span>01 / 04</span><strong>{['Nhìn rõ hơn.', 'Chỉ dữ liệu cần thiết.', 'Theo mục tiêu của bạn.', 'Bắt đầu từ hôm nay.'][step]}</strong><div><i /><i /><i /><i /></div></div></main></div>
}
