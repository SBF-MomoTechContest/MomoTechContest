// Chuyển từ SBF_User_Desktop_Lowfi.html (mục f3) — F3 · Lịch sử giao dịch.
// Dữ liệu hiện đang để cứng trong giao diện (đúng như wireframe). Khi nối BE, thay bằng dữ liệu từ src/services.
export default function History() {
  return (
    <>
      <div className="r">
        <div>
          <h2>Lịch sử giao dịch</h2>
        </div>
        <span className="btn s">+ Thêm giao dịch tiền mặt</span>
      </div>
      <div className="g g21" style={{ alignItems: 'start' }}>
        <div className="card">
          <div className="rs" style={{ marginBottom: '12px' }}>
            <div className="in" style={{ flex: '2' }}>Tìm theo số tiền</div>
            <div className="seg" style={{ flex: '3' }}>
              <span className="on">Tất cả</span>
              <span>Tiền vào</span>
              <span>Tiền ra</span>
              <span>Cần xác nhận (1)</span>
            </div>
            <div className="in">Tháng 5 ▾</div>
          </div>
          <div className="vn" style={{ marginTop: '12px' }}>Hôm nay · 12/05</div>
          <div className="row">
            <span className="ic"></span>
            <div className="i">
              <b>Khoản chi</b>
              <small>14:32</small>
            </div>
            <span className="chip neg">Ảnh hưởng kế hoạch</span>
            <span className="amt neg">−3.000.000 ₫</span>
            <span>›</span>
          </div>
          <div className="row">
            <span className="ic"></span>
            <div className="i">
              <b>Khoản chi</b>
              <small>08:40 · SBF cần bạn xác nhận số tiền và chiều giao dịch</small>
            </div>
            <span className="chip k">Cần xác nhận</span>
            <span className="amt">−185.000 ₫</span>
            <span className="btn s sm2">Xác nhận</span>
          </div>
          <div className="vn" style={{ marginTop: '12px' }}>Hôm qua · 11/05</div>
          <div className="row">
            <span className="ic"></span>
            <div className="i">
              <b>Khoản chi</b>
              <small>12:30</small>
            </div>
            <span className="amt">−420.000 ₫</span>
            <span>›</span>
          </div>
          <div className="row">
            <span className="ic"></span>
            <div className="i">
              <b>Khoản chi</b>
              <small>19:10</small>
            </div>
            <span className="amt">−95.000 ₫</span>
            <span>›</span>
          </div>
          <div className="vn" style={{ marginTop: '12px' }}>10/05</div>
          <div className="row">
            <span className="ic"></span>
            <div className="i">
              <b>Khoản chi</b>
              <small>10:02</small>
            </div>
            <span className="chip">Đã phân tích</span>
            <span className="amt">−1.200.000 ₫</span>
            <span>›</span>
          </div>
          <div className="vn" style={{ marginTop: '12px' }}>05/05</div>
          <div className="row">
            <span className="ic"></span>
            <div className="i">
              <b>Khoản thu</b>
              <small>09:05</small>
            </div>
            <span className="amt pos">+10.000.000 ₫</span>
            <span>›</span>
          </div>
          <div className="card f dsg" style={{ marginTop: '12px', textAlign: 'center' }}>
            <p className="sm mut">Khi lọc không có kết quả: "Không có giao dịch phù hợp" · [Xoá bộ lọc]</p>
          </div>
        </div>
        <div className="col">
          <div className="card f">
            <span className="eb">Tháng 5 (đã ghi nhận)</span>
            <div className="row">
              <div className="i">Tiền vào</div>
              <b>+10.000.000 ₫</b>
            </div>
            <div className="row">
              <div className="i">Tiền ra</div>
              <b>−4.900.000 ₫</b>
            </div>
            <div className="row">
              <div className="i">Cần xác nhận</div>
              <b>1 giao dịch</b>
            </div>
          </div>
          <div className="note dsg">Bấm giao dịch đã rõ → Báo cáo giao dịch (F4). Giao dịch "Cần xác nhận" → xác nhận trước, chưa phân tích.</div>
        </div>
      </div>
    </>
  )
}
