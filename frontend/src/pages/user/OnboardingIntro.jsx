import { useNavigate } from 'react-router-dom'
import BrandMark from '../../components/BrandMark.jsx'
import Steps from '../../components/Steps.jsx'
import useUserData from '../../hooks/useUserData.js'

// Bắt đầu 1/4 — Giá trị & chọn thiết bị. Lựa chọn thiết bị được lưu vào hồ sơ.
const DEVICES = [
  { id: 'android', name: 'Android', text: 'Bạn cho phép SBF đọc thông báo giao dịch ngay trong phần cài đặt của điện thoại.' },
  { id: 'ios', name: 'iPhone (iOS)', text: 'Bạn cài một lối tắt (Shortcut) để thông báo từ mỗi ứng dụng được gửi cho SBF.' },
]

export default function OnboardingIntro() {
  const navigate = useNavigate()
  const [profile, setProfile] = useUserData('profile')

  return (
    <>
      <div className="ptop">
        <BrandMark />
        <button type="button" className="linkbtn" onClick={() => navigate('/user')}>Thoát để sau</button>
      </div>
      <div className="main">
        <Steps current={1} />
        <div className="col" style={{ gap: '16px' }}>
          <h2 style={{ fontSize: '56px', lineHeight: '1.15', maxWidth: '900px' }}>Hiểu một khoản chi sẽ thay đổi kế hoạch của bạn thế nào.</h2>
          <p className="mut" style={{ fontSize: '18px', maxWidth: '700px' }}>SBF đọc các thông báo giao dịch mà bạn cho phép, rồi giúp bạn hình dung mỗi khoản chi ảnh hưởng thế nào đến mục tiêu. SBF không chuyển tiền và không quyết định thay bạn.</p>
          <p className="sm mut" style={{ fontWeight: 500 }}>Super Best Friend · Simply Better Finance</p>
        </div>
        <div>
          <label className="l">Bạn đang dùng điện thoại nào?</label>
          <div className="g g2" style={{ maxWidth: '820px' }}>
            {DEVICES.map((d) => (
              <button
                key={d.id}
                type="button"
                className={`opt${profile.device === d.id ? ' sel' : ''}`}
                aria-pressed={profile.device === d.id}
                onClick={() => setProfile({ ...profile, device: d.id })}
              >
                <div>
                  <h4>{d.name}</h4>
                  <p className="sm mut">{d.text}</p>
                </div>
              </button>
            ))}
          </div>
        </div>
        <div className="note" style={{ maxWidth: '820px' }}>Bạn sẽ kết nối trên điện thoại. Ở bước tiếp theo, SBF có mã QR để bạn mở nhanh.</div>
        <div className="rs">
          <button type="button" className="btn" onClick={() => navigate('/user/bat-dau/2')}>Tiếp tục</button>
          <button type="button" className="btn t" onClick={() => navigate('/user/bat-dau/2')}>SBF đọc những gì?</button>
        </div>
      </div>
    </>
  )
}
