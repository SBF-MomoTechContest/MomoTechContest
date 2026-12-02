// Chuyển từ SBF_User_Desktop_Lowfi.html (mục f1b) — F1b · Tổng quan — các tình huống đặc biệt.
// Dữ liệu hiện đang để cứng trong giao diện (đúng như wireframe). Khi nối BE, thay bằng dữ liệu từ src/services.
export default function OverviewStates() {
  return (
    <>
      <div className="r">
        <h2>Tổng quan</h2>
        <span className="btn">+ Thử khoản chi/thu</span>
      </div>
      <div className="g g3">
        <div className="card col">
          <div className="vn dsg">A · Chưa có mục tiêu</div>
          <div className="ctx">Tình huống: bạn đã bỏ qua bước tạo mục tiêu lúc bắt đầu.</div>
          <div className="card f">
            <span className="eb">
              Tiền dự kiến còn lại{' '}
              <span className="info">
                <span className="iq">i</span>
                <span className="tip">Số tiền SBF ước tính bạn còn dùng được đến kỳ thu nhập tiếp theo. Không phải số dư tài khoản.</span>
              </span>
            </span>
            <div className="num m">Từ 4,2 đến 5,0 triệu ₫</div>
          </div>
          <h4>Bạn chưa đặt mục tiêu nào</h4>
          <p className="sm mut">Khi có mục tiêu, SBF sẽ cho bạn biết mỗi khoản chi làm thời gian đạt mục tiêu thay đổi thế nào.</p>
          <span className="btn s">Thêm mục tiêu</span>
        </div>
        <div className="card col">
          <div className="vn dsg">B · Chưa đủ lịch sử</div>
          <div className="ctx">Tình huống: tài khoản mới, SBF mới nhận 6 giao dịch.</div>
          <div className="ph" style={{ height: '110px' }}>Minh hoạ "đang tìm hiểu nhịp chi tiêu"</div>
          <h4>SBF đang làm quen với nhịp chi tiêu của bạn</h4>
          <p className="sm mut">SBF cần thêm một chút lịch sử giao dịch để đưa ra dự báo đáng tin cậy.</p>
          <div className="bar">
            <i style={{ width: '35%' }}></i>
          </div>
          <p className="sm mut">Đã nhận 6 giao dịch. Càng nhiều giao dịch, ước lượng càng chắc.</p>
          <span className="btn s">Xem lịch sử</span>
        </div>
        <div className="card col">
          <div className="vn dsg">C · Không có thay đổi đáng chú ý</div>
          <div className="ctx">Tình huống: các giao dịch tuần này đều nhỏ, không làm đổi ngày đạt mục tiêu.</div>
          <div className="mood eq">
            <span className="lead">Yên tâm,</span>
            {' '}kế hoạch của bạn đang ổn định.
          </div>
          <div className="card f">
            <p className="sm">Học phí dự kiến đạt vào cuối tháng 6, còn khoảng từ 45 đến 49 ngày nữa.</p>
          </div>
          <span className="btn s">Thử khoản chi/thu</span>
        </div>
      </div>
    </>
  )
}
