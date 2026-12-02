// Viết tay (không sinh tự động): bước "Xác nhận giao dịch" lấy từ tình huống số 3 trong
// wireframe F4b, để luồng Lịch sử → Xác nhận → Báo cáo có một trang riêng thay vì bảng tình huống.
export default function TransactionConfirm() {
  return (
    <>
      <div className="r">
        <div>
          <h2>Xác nhận giao dịch</h2>
          <p className="sm mut">SBF cần bạn kiểm tra khoản này trước khi phân tích.</p>
        </div>
        <span className="btn t">‹ Về Lịch sử</span>
      </div>
      <div className="card col" style={{ maxWidth: 620 }}>
        <span className="chip k" style={{ alignSelf: 'flex-start' }}>Cần xác nhận</span>
        <h4>Bạn kiểm tra giúp SBF khoản này nhé</h4>
        <p className="sm mut">SBF chưa chắc về số tiền hoặc chiều giao dịch, nên cần bạn xác nhận trước khi phân tích.</p>
        <p className="sm">Khoản chi 185.000 ₫ · 12/05 lúc 08:40</p>
        <div>
          <label className="l">Số tiền (₫)</label>
          <div className="in">185.000</div>
        </div>
        <div>
          <label className="l">Chiều giao dịch</label>
          <div className="seg">
            <span className="on">Tiền ra</span>
            <span>Tiền vào</span>
          </div>
        </div>
        <span className="btn">Xác nhận & phân tích</span>
      </div>
    </>
  )
}
