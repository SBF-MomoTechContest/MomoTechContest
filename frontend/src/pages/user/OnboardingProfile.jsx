import { useNavigate } from 'react-router-dom'
import BrandMark from '../../components/BrandMark.jsx'
import Steps from '../../components/Steps.jsx'
import useUserData from '../../hooks/useUserData.js'
import { ADDRESSES, AGES, STATUSES, TONES, voice } from '../../utils/voice.js'

// Bắt đầu 3/4 — "Về bạn". Mọi lựa chọn được lưu ngay vào hồ sơ, và khung "Xem thử" đổi theo.
// Hồ sơ chỉ đổi cách SBF diễn đạt; riêng "tone" khớp tham số tone=neutral|warm|concise của API báo cáo (BE).
export default function OnboardingProfile() {
  const navigate = useNavigate()
  const [profile, setProfile] = useUserData('profile')
  const set = (patch) => setProfile({ ...profile, ...patch })
  const v = voice(profile)
  const pv = v.preview()
  const next = () => navigate('/user/bat-dau/4')

  return (
    <>
      <div className="ptop">
        <BrandMark />
        <button type="button" className="linkbtn" onClick={next}>Bỏ qua</button>
      </div>
      <div className="main">
        <Steps current={3} />
        <div className="r">
          <div>
            <h2>Cho SBF biết đôi chút về bạn</h2>
            <p className="sm mut">Để SBF nói chuyện theo cách bạn thấy thoải mái. Bạn có thể bỏ qua bước này và chỉnh lại trong Cài đặt.</p>
          </div>
          <span className="chip">Tuỳ chọn</span>
        </div>
        <div className="g g21" style={{ alignItems: 'start' }}>
          <div className="card col" style={{ gap: '18px' }}>
            <div>
              <label className="l" htmlFor="nick">Bạn muốn SBF gọi bạn là gì?</label>
              <div className="in e">
                <input id="nick" value={profile.nickname} maxLength={30} placeholder="Ví dụ: An" onChange={(e) => set({ nickname: e.target.value })} />
              </div>
            </div>
            <div>
              <label className="l">SBF nên xưng hô thế nào?</label>
              <div className="rs">
                {ADDRESSES.map((a) => (
                  <button key={a.id} type="button" className={`chip${profile.address === a.id ? ' k' : ''}`} onClick={() => set({ address: a.id })}>{a.id}</button>
                ))}
              </div>
            </div>
            <div>
              <label className="l">Bạn thuộc nhóm tuổi nào?</label>
              <div className="rs">
                {AGES.map((a) => (
                  <button key={a} type="button" className={`chip${profile.age === a ? ' k' : ''}`} onClick={() => set({ age: profile.age === a ? null : a })}>{a}</button>
                ))}
              </div>
            </div>
            <div>
              <label className="l">Hiện tại bạn đang là</label>
              <div className="rs">
                {STATUSES.map((s) => (
                  <button key={s} type="button" className={`chip${profile.status === s ? ' k' : ''}`} onClick={() => set({ status: profile.status === s ? null : s })}>{s}</button>
                ))}
              </div>
            </div>
            <div>
              <label className="l">SBF nên nói chuyện thế nào?</label>
              <div className="g g3" style={{ gap: '12px' }}>
                {TONES.map((t) => (
                  <button key={t.id} type="button" className={`opt${profile.tone === t.id ? ' sel' : ''}`} aria-pressed={profile.tone === t.id} onClick={() => set({ tone: t.id })}>
                    <div><h4>{t.label}</h4></div>
                  </button>
                ))}
              </div>
            </div>
            <div className="rs">
              <button type="button" className="btn" onClick={next}>Tiếp tục</button>
              <button type="button" className="btn t" onClick={next}>Bỏ qua</button>
            </div>
          </div>
          <div className="card f col">
            <span className="eb">Xem thử</span>
            <div className="mood down">
              {pv.lead && <span className="lead">{pv.lead}</span>} {pv.text}
            </div>
            <p className="sm mut">Phong cách này chỉ thay đổi cách SBF diễn đạt. Số liệu của bạn vẫn giữ nguyên.</p>
          </div>
        </div>
      </div>
    </>
  )
}
