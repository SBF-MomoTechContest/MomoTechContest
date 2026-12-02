// Chuyển từ SBF_User_Desktop_Lowfi.html (mục f0a) — F0a · Bắt đầu 1/4 — Giá trị & chọn thiết bị.
// Dữ liệu hiện đang để cứng trong giao diện (đúng như wireframe). Khi nối BE, thay bằng dữ liệu từ src/services.
export default function OnboardingIntro() {
  return (
    <>
      <div className="ptop">
        <span className="brand" style={{ fontSize: '30px' }}>SBF.</span>
        <span className="sm mut">Thoát để sau</span>
      </div>
      <div className="main">
        <div className="steps">
          <b className="on">1</b>
          {' '}Giới thiệu & thiết bị{' '}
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
          <b>4</b>
          {' '}Mục tiêu
        </div>
        <div className="col" style={{ gap: '16px' }}>
          <h2 style={{ fontSize: '56px', lineHeight: '1.15', maxWidth: '900px' }}>Hiểu một khoản chi sẽ thay đổi kế hoạch của bạn thế nào.</h2>
          <p className="mut" style={{ fontSize: '18px', maxWidth: '700px' }}>SBF đọc các thông báo giao dịch mà bạn cho phép, rồi giúp bạn hình dung mỗi khoản chi ảnh hưởng thế nào đến mục tiêu. SBF không chuyển tiền và không quyết định thay bạn.</p>
        </div>
        <div>
          <label className="l">Bạn đang dùng điện thoại nào?</label>
          <div className="g g2" style={{ maxWidth: '820px' }}>
            <div className="opt sel">
              <span className="ic"></span>
              <div>
                <h4>Android</h4>
                <p className="sm mut">Bạn cho phép SBF đọc thông báo giao dịch ngay trong phần cài đặt của điện thoại.</p>
              </div>
            </div>
            <div className="opt">
              <span className="ic"></span>
              <div>
                <h4>iPhone (iOS)</h4>
                <p className="sm mut">Bạn cài một lối tắt (Shortcut) để thông báo từ mỗi ứng dụng được gửi cho SBF.</p>
              </div>
            </div>
          </div>
        </div>
        <div className="note" style={{ maxWidth: '820px' }}>Bạn sẽ kết nối trên điện thoại. Ở bước tiếp theo, SBF có mã QR để bạn mở nhanh.</div>
        <div className="rs">
          <span className="btn">Tiếp tục</span>
          <span className="btn t">SBF đọc những gì?</span>
        </div>
      </div>
    </>
  )
}
