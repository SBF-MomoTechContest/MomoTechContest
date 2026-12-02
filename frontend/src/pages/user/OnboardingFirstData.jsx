// Chuyển từ SBF_User_Desktop_Lowfi.html (mục f0c) — F0d · Bắt đầu 4/4 — Trạng thái nhận dữ liệu + tạo mục tiêu (tuỳ chọn).
// Dữ liệu hiện đang để cứng trong giao diện (đúng như wireframe). Khi nối BE, thay bằng dữ liệu từ src/services.
export default function OnboardingFirstData() {
  return (
    <>
      <div className="ptop">
        <span className="brand" style={{ fontSize: '30px' }}>SBF.</span>
        <span></span>
      </div>
      <div className="main">
        <div className="steps">
          <b>1</b>
          {' '}Giới thiệu{' '}
          <span>—</span>
          {' '}
          <b>2</b>
          {' '}Kết nối{' '}
          <span>—</span>
          {' '}
          <b>3</b>
          {' '}Về bạn{' '}
          <span>—</span>
          {' '}
          <b className="on">4</b>
          {' '}Mục tiêu
        </div>
        <h2>Đang chờ dữ liệu đầu tiên</h2>
        <div className="g g3">
          <div className="card">
            <span className="chip k">Đang chờ</span>
            <h4 style={{ marginTop: '10px' }}>Đã kết nối, đang chờ thông báo đầu tiên</h4>
            <p className="sm mut">Khi bạn có giao dịch mới, SBF sẽ tự cập nhật tại đây.</p>
          </div>
          <div className="card">
            <span className="chip">Đã nhận</span>
            <h4 style={{ marginTop: '10px' }}>SBF đã nhận 3 giao dịch</h4>
            <p className="sm mut">Lần nhận gần nhất: 12/05 lúc 14:32</p>
          </div>
          <div className="card">
            <span className="chip">Có vấn đề</span>
            <h4 style={{ marginTop: '10px' }}>SBF chưa nhận được dữ liệu</h4>
            <p className="sm mut">Bạn thử kiểm tra lại quyền đọc thông báo hoặc xem lại hướng dẫn nhé.</p>
          </div>
        </div>
        <p className="sm mut dsg">Ba trạng thái trên là biến thể của cùng một khối trạng thái.</p>
        <div className="card">
          <div className="r">
            <div>
              <h3>Bạn muốn dành dụm cho điều gì?</h3>
            </div>
            <span className="chip">Tuỳ chọn</span>
          </div>
          <div className="g g2" style={{ marginTop: '16px' }}>
            <div>
              <label className="l">Tên mục tiêu</label>
              <div className="in">Học phí</div>
            </div>
            <div>
              <label className="l">Số tiền mục tiêu</label>
              <div className="in">12.000.000 ₫</div>
            </div>
            <div>
              <label className="l">Bạn đã để dành (do bạn nhập)</label>
              <div className="in">7.800.000 ₫</div>
            </div>
            <div>
              <label className="l">Ngày mong muốn</label>
              <div className="in">
                30/06{' '}
                <span className="ic"></span>
              </div>
            </div>
          </div>
        </div>
        <div className="rs">
          <span className="btn">Lưu mục tiêu & vào Tổng quan</span>
          <span className="btn s">Để sau, vào Tổng quan</span>
        </div>
      </div>
    </>
  )
}
