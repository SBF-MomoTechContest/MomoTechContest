// Chuyển từ SBF_User_Desktop_Lowfi.html (mục f5a) — F5a · Thử khoản chi/thu — nhập.
// Dữ liệu hiện đang để cứng trong giao diện (đúng như wireframe). Khi nối BE, thay bằng dữ liệu từ src/services.
export default function TryTransaction() {
  return (
    <>
      <div>
        <h2>Thử khoản chi/thu</h2>
      </div>
      <div className="g" style={{ gridTemplateColumns: '420px 1fr', alignItems: 'start' }}>
        <div className="card col" style={{ gap: '16px' }}>
          <div className="seg">
            <span className="on">Khoản chi</span>
            <span>Khoản thu</span>
          </div>
          <div>
            <label className="l">Số tiền (₫)</label>
            <div className="in e">2.000.000</div>
            <div className="rs" style={{ marginTop: '8px' }}>
              <span className="chip">500 nghìn</span>
              <span className="chip">1 triệu</span>
              <span className="chip">3 triệu</span>
              <span className="chip">5 triệu</span>
            </div>
          </div>
          <div>
            <label className="l">Thời điểm dự kiến</label>
            <div className="in">
              20/05{' '}
              <span className="ic"></span>
            </div>
          </div>
          <div>
            <label className="l">So sánh với mục tiêu</label>
            <div className="in">Học phí (ưu tiên) ▾</div>
          </div>
          <div className="card f r" style={{ borderStyle: 'dashed', padding: '14px 16px' }}>
            <span>+ Thêm khoản thứ 2</span>
            <span className="chip">Sắp ra mắt</span>
          </div>
          <div className="card f r" style={{ borderStyle: 'dashed', padding: '14px 16px' }}>
            <span>+ Thêm khoản thứ 3</span>
            <span className="chip">Sắp ra mắt</span>
          </div>
          <span className="btn w">Xem tác động</span>
          <p className="sm mut">Đây chỉ là kịch bản thử, sẽ không được ghi vào lịch sử giao dịch của bạn.</p>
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
