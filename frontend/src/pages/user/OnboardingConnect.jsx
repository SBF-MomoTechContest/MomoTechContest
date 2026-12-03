import { useNavigate } from 'react-router-dom'
import BrandMark from '../../components/BrandMark.jsx'
import Steps from '../../components/Steps.jsx'
import useUserData from '../../hooks/useUserData.js'

// Bắt đầu 2/4 — Hướng dẫn kết nối. Bấm "Tôi đã kết nối xong" sẽ ghi trạng thái "đang chờ thông báo đầu tiên"
// (mô phỏng). Khi nối BE: gọi API kiểm tra kết nối thật thay cho trạng thái giả này.
const STEP2 = {
  android: 'Vào Cài đặt và bật “Quyền truy cập thông báo” cho SBF. Hình minh hoạ bên dưới sẽ chỉ bạn từng bước trên Android.',
  ios: 'Mở ứng dụng Phím tắt (Shortcuts), tạo một lối tắt tự động cho mỗi ứng dụng bạn chọn. Hình minh hoạ bên dưới sẽ chỉ bạn từng bước trên iPhone.',
}

export default function OnboardingConnect() {
  const navigate = useNavigate()
  const [profile, setProfile] = useUserData('profile')
  const [, setConnection] = useUserData('connection')
  const device = profile.device || 'android'

  function done() {
    setConnection({
      status: 'waiting',
      startedAt: Date.now(),
      apps: [{ id: 'a1', name: 'Ứng dụng thanh toán 1', ok: true, last: null }],
    })
    navigate('/user/bat-dau/3')
  }

  return (
    <>
      <div className="ptop">
        <BrandMark />
        <button type="button" className="linkbtn" onClick={() => navigate('/user/bat-dau/1')}>Quay lại</button>
      </div>
      <div className="main">
        <Steps current={2} />
        <h2>Kết nối ứng dụng của bạn</h2>
        <div className="seg" style={{ maxWidth: '320px' }}>
          <button type="button" className={device === 'android' ? 'on' : ''} onClick={() => setProfile({ ...profile, device: 'android' })}>Android</button>
          <button type="button" className={device === 'ios' ? 'on' : ''} onClick={() => setProfile({ ...profile, device: 'ios' })}>iOS</button>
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
                <h4>{device === 'android' ? 'Cho phép SBF đọc thông báo' : 'Cài lối tắt cho SBF'}</h4>
                <p className="sm mut">{STEP2[device]}</p>
                <div className="ph" style={{ height: '110px', marginTop: '10px' }}>Ảnh/GIF hướng dẫn ({device === 'android' ? 'Android' : 'iPhone'})</div>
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
          <button type="button" className="btn" onClick={done}>Tôi đã kết nối xong</button>
          <button type="button" className="btn s" onClick={() => navigate('/user/bat-dau/3')}>Để sau</button>
        </div>
      </div>
    </>
  )
}
