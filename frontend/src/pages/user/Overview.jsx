// Chuyển từ SBF_User_Desktop_Lowfi.html (mục f1) — F1 · Tổng quan.
// Dữ liệu hiện đang để cứng trong giao diện (đúng như wireframe). Khi nối BE, thay bằng dữ liệu từ src/services.
export default function Overview() {
  return (
    <>
      <div className="r">
        <div>
          <h2>Tổng quan</h2>
          <p className="sm mut">Cập nhật hôm nay, 14:40</p>
        </div>
        <span className="btn">+ Thử khoản chi/thu</span>
      </div>
      <div className="g g21">
        <div className="card col hero" style={{ gap: '14px' }}>
          <div className="r">
            <span className="eb">Thay đổi đáng chú ý nhất</span>
            <span className="chip">Hôm nay</span>
          </div>
          <h3 style={{ fontSize: '28px' }}>
            Ôi không, khoản chi 3.000.000 ₫ có thể làm mục tiêu Học phí chậm{' '}
            <span className="neg">khoảng từ 10 đến 15 ngày</span>
          </h3>
          <p className="mut">Khoản này cao hơn mức bạn thường chi, nhưng bạn vẫn có cách để điều chỉnh.</p>
          <div className="rs">
            <span className="btn">Xem báo cáo</span>
            <span className="btn s">Bỏ qua</span>
          </div>
        </div>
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
          <p className="sm mut">Số tiền bạn có thể dùng đến kỳ thu nhập tiếp theo, khoảng đầu tháng 6.</p>
        </div>
      </div>
      <div className="g g2">
        <div className="card">
          <div className="r">
            <h3>Mục tiêu của bạn</h3>
            <span className="btn t">Xem kế hoạch</span>
          </div>
          <div className="row" style={{ display: 'block' }}>
            <div className="r">
              <div>
                <b>Học phí</b>
                {' '}
                <span className="chip">Ưu tiên</span>
                <div className="sm mut">7.800.000 / 12.000.000 ₫</div>
              </div>
              <b style={{ fontSize: '20px' }}>65%</b>
            </div>
            <div className="bar" style={{ margin: '8px 0' }}>
              <i style={{ width: '65%' }}></i>
            </div>
            <div className="card f" style={{ padding: '14px 16px' }}>
              <p className="sm">
                Với tiến độ hiện tại, khoảng từ{' '}
                <b>59 đến 64 ngày</b>
                {' '}nữa bạn có thể đạt mục tiêu Học phí{' '}
                <span className="mut">(giữa tháng 7, thay vì cuối tháng 6).</span>
              </p>
            </div>
          </div>
          <div className="row">
            <div className="i">
              <b>Chuyến đi mới</b>
              <small>1.200.000 / 6.000.000 ₫</small>
              <div className="bar" style={{ marginTop: '8px' }}>
                <i style={{ width: '20%' }}></i>
              </div>
            </div>
            <b>20%</b>
          </div>
        </div>
        <div className="card">
          <div className="r">
            <h3>Giao dịch gần đây</h3>
            <span className="btn t">Xem tất cả</span>
          </div>
          <div className="row">
            <span className="ic"></span>
            <div className="i">
              <b>Khoản chi</b>
              <small>Hôm nay</small>
            </div>
            <span className="chip neg">Ảnh hưởng kế hoạch</span>
            <span className="amt neg">−3.000.000 ₫</span>
          </div>
          <div className="row">
            <span className="ic"></span>
            <div className="i">
              <b>Khoản chi</b>
              <small>Hôm nay</small>
            </div>
            <span className="chip k">Cần xác nhận</span>
            <span className="amt">−185.000 ₫</span>
          </div>
          <div className="row">
            <span className="ic"></span>
            <div className="i">
              <b>Khoản chi</b>
              <small>Hôm qua</small>
            </div>
            <span className="amt">−420.000 ₫</span>
          </div>
        </div>
      </div>
    </>
  )
}
