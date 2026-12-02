// Chuyển từ SBF_User_Desktop_Lowfi.html (mục f0b) — F0b · Bắt đầu 2/4 — Hướng dẫn kết nối, quyền & phạm vi dữ liệu.
// Dữ liệu hiện đang để cứng trong giao diện (đúng như wireframe). Khi nối BE, thay bằng dữ liệu từ src/services.
export default function OnboardingConnect() {
  return (
    <>
      <div className="ptop">
        <span className="brand" style={{ fontSize: '30px' }}>SBF.</span>
        <span className="sm mut">Quay lại</span>
      </div>
      <div className="main">
        <div className="steps">
          <b>1</b>
          {' '}Giới thiệu{' '}
          <span>—</span>
          {' '}
          <b className="on">2</b>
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
        <h2>Kết nối ứng dụng của bạn</h2>
        <div className="seg" style={{ maxWidth: '320px' }}>
          <span className="on">Android</span>
          <span>iOS</span>
        </div>
        <div className="g g21">
          <div className="card col" style={{ gap: '0' }}>
            <h3 style={{ marginBottom: '16px' }}>Chỉ 4 bước trên điện thoại của bạn</h3>
            <div className="stp cur">
              <div className="stn on">1</div>
              <div className="stb">
                <h4>Mở SBF trên điện thoại</h4>
                <p className="sm mut">Bạn có thể quét mã QR bên cạnh để mở nhanh, rồi đăng nhập bằng cùng tài khoản đang dùng trên máy tính.</p>
              </div>
            </div>
            <div className="stp">
              <div className="stn">2</div>
              <div className="stb">
                <h4>Cho phép SBF đọc thông báo</h4>
                <p className="sm mut">Vào Cài đặt và bật “Quyền truy cập thông báo” cho SBF. Hình minh hoạ bên dưới sẽ chỉ bạn từng bước trên Android.</p>
                <div className="ph" style={{ height: '110px', marginTop: '10px' }}>Ảnh/GIF hướng dẫn bật quyền (Android)</div>
              </div>
            </div>
            <div className="stp">
              <div className="stn">3</div>
              <div className="stb">
                <h4>Chọn ứng dụng bạn muốn kết nối</h4>
                <p className="sm mut">SBF chỉ đọc thông báo từ những ứng dụng bạn chọn, và bạn có thể thay đổi bất cứ lúc nào.</p>
              </div>
            </div>
            <div className="stp">
              <div className="stn">4</div>
              <div className="stb">
                <h4>Quay lại đây để kiểm tra</h4>
                <p className="sm mut">Khi SBF nhận được thông báo giao dịch đầu tiên, màn hình này sẽ tự cập nhật cho bạn.</p>
              </div>
            </div>
          </div>
          <div className="col">
            <div className="card col" style={{ alignItems: 'center', textAlign: 'center' }}>
              <div className="ph" style={{ width: '200px', height: '200px' }}>QR · Tiếp tục trên điện thoại</div>
              <p className="sm mut">Quét mã QR để mở SBF trên điện thoại của bạn</p>
            </div>
            <div className="card f col">
              <h4>SBF đọc những gì từ thông báo của bạn?</h4>
              <ul className="b sm">
                <li>SBF chỉ đọc những gì cần thiết: số tiền, khoản đó là thu hay chi, và thời điểm giao dịch.</li>
                <li>SBF không bao giờ đọc mật khẩu, mã OTP hay tin nhắn cá nhân của bạn.</li>
                <li>Nội dung thông báo gốc chỉ được giữ tạm thời để xử lý, không lưu lâu dài.</li>
                <li>Bạn có thể ngắt kết nối bất cứ lúc nào trong Cài đặt.</li>
              </ul>
            </div>
          </div>
        </div>
        <div className="rs">
          <span className="btn">Tôi đã kết nối xong</span>
          <span className="btn s">Để sau</span>
        </div>
      </div>
    </>
  )
}
