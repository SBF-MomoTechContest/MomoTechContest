// Chuyển từ SBF_User_Desktop_Lowfi.html (mục f2) — F2 · Kế hoạch.
// Dữ liệu hiện đang để cứng trong giao diện (đúng như wireframe). Khi nối BE, thay bằng dữ liệu từ src/services.
export default function Plan() {
  return (
    <>
      <div className="r">
        <h2>Kế hoạch</h2>
        <span className="btn">+ Thêm mục tiêu</span>
      </div>
      <div className="card col" style={{ gap: '16px' }}>
        <div className="r">
          <span className="eb">Mục tiêu ưu tiên</span>
          <div className="rs">
            <span className="btn s">Sửa</span>
            <span className="btn s">Tạm dừng</span>
          </div>
        </div>
        <div className="r">
          <h3 style={{ fontSize: '32px' }}>Học phí</h3>
          <span className="chip">Độ chắc chắn: Trung bình</span>
          {' '}
          <span className="info">
            <span className="iq">i</span>
            <span className="tip">Mức tin cậy của ước lượng, tuỳ lượng dữ liệu SBF có về bạn.</span>
          </span>
        </div>
        <div className="r">
          <div className="num">
            7.800.000 ₫{' '}
            <span className="sm mut" style={{ fontWeight: '400' }}>/ 12.000.000 ₫</span>
            {' '}
            <span className="info">
              <span className="iq">i</span>
              <span className="tip">Số tiền đã để dành do bạn tự nhập.</span>
            </span>
          </div>
          <b style={{ fontSize: '24px' }}>65%</b>
        </div>
        <div className="bar">
          <i style={{ width: '65%' }}></i>
        </div>
        <div className="g g3">
          <div className="card f">
            <span className="sm mut">Bạn muốn đạt</span>
            <div className="num m" title="30/06">Cuối tháng 6</div>
          </div>
          <div className="card f">
            <span className="sm mut">SBF dự kiến hiện tại</span>
            <div className="num m rd" title="Từ 10/07 đến 15/07">Giữa tháng 7</div>
          </div>
          <div className="card f">
            <span className="sm mut">Thay đổi</span>
            <div className="num m rd">Chậm khoảng từ 10 đến 15 ngày</div>
            <span className="sm mut">So với dự kiến trước khi bạn chi 3.000.000 ₫ vào ngày 12/05.</span>
          </div>
        </div>
      </div>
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
          <span className="btn s">Xem thêm gợi ý ›</span>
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
      <div className="card">
        <h3>Mục tiêu khác</h3>
        <div className="row">
          <div className="i">
            <b>Chuyến đi mới</b>
            {' '}
            <span className="chip">Chưa ưu tiên</span>
            <small>1.200.000 / 6.000.000 ₫ · mong muốn cuối tháng 12</small>
            <div className="bar" style={{ marginTop: '8px' }}>
              <i style={{ width: '20%' }}></i>
            </div>
          </div>
          <span className="btn s">Đặt ưu tiên</span>
          <span className="btn s">Sửa</span>
          <span className="btn s">Tạm dừng</span>
        </div>
      </div>
    </>
  )
}
