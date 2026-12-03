import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import useConnection from '../../hooks/useConnection.js'
import useUserData from '../../hooks/useUserData.js'
import { clearUserData, exportUserData } from '../../services/userData.js'
import { ADDRESSES, AGES, STATUSES, TONES } from '../../utils/voice.js'

// Cài đặt: ứng dụng đã kết nối, quyền, thông báo, "Cách SBF nói chuyện với bạn" và dữ liệu cá nhân.
// Mọi công tắc, chỉnh sửa đều lưu theo tài khoản (xem services/userData.js).
const toneLabel = (id) => TONES.find((t) => t.id === id)?.label || ''

function Toggle({ on, onChange, label }) {
  return <button type="button" role="switch" aria-checked={on} aria-label={label} className={`tg${on ? '' : ' off'}`} onClick={() => onChange(!on)}></button>
}

export default function Settings() {
  const navigate = useNavigate()
  const [connection, setConnection] = useConnection()
  const [settings, setSettings] = useUserData('settings')
  const [profile, setProfile] = useUserData('profile')
  const [editing, setEditing] = useState(false)
  const [showData, setShowData] = useState(false)
  const [toast, setToast] = useState('')

  const say = (text) => {
    setToast(text)
    setTimeout(() => setToast(''), 2600)
  }
  const apps = connection.apps || []
  const set = (patch) => setProfile({ ...profile, ...patch })

  function addApp() {
    const n = apps.length + 1
    setConnection({ ...connection, status: connection.status === 'none' ? 'received' : connection.status, received: connection.received || 3, apps: [...apps, { id: `a${Date.now()}`, name: `Ứng dụng thanh toán ${n}`, ok: true, last: 'vừa kết nối' }] })
    say('Đã thêm một ứng dụng để thử.')
  }
  function check(app) {
    setConnection({ ...connection, apps: apps.map((a) => (a.id === app.id ? { ...a, ok: true, last: 'vừa kiểm tra' } : a)) })
    say('SBF đã kiểm tra lại và nhận được dữ liệu.')
  }
  function download() {
    const blob = new Blob([JSON.stringify(exportUserData(), null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'sbf-du-lieu-cua-toi.json'
    a.click()
    URL.revokeObjectURL(url)
    say('Đã xuất dữ liệu của bạn.')
  }

  return (
    <>
      <h2>Cài đặt</h2>
      <div className="card">
        <div className="r">
          <h3>Ứng dụng đã kết nối</h3>
          <button type="button" className="btn s" onClick={addApp}>+ Thêm ứng dụng</button>
        </div>
        {!apps.length && (
          <div className="row">
            <div className="i">Bạn chưa kết nối ứng dụng nào.<small>Kết nối để SBF bắt đầu nhận thông báo giao dịch.</small></div>
            <button type="button" className="btn s sm2" onClick={() => navigate('/user/bat-dau/2')}>Kết nối ứng dụng</button>
          </div>
        )}
        {apps.map((a) => (
          <div className="row" key={a.id}>
            <div className="i">
              <b>{a.name}</b>
              <small>{profile.device === 'ios' ? 'iPhone · lối tắt (Shortcut)' : 'Android · quyền đọc thông báo'}</small>
            </div>
            <div style={{ width: '220px' }}>
              <span className={`chip${a.ok ? '' : ' k'}`}>{a.ok ? 'Đang hoạt động' : 'Không nhận được dữ liệu'}</span>
              <small className="mut sm" style={{ display: 'block' }}>Nhận gần nhất: {a.last || 'chưa có'}</small>
            </div>
            {a.ok ? (
              <button type="button" className="btn s sm2" onClick={() => navigate(`/user/tinh-huong/f6b?m=1&app=${a.id}`)}>Ngắt kết nối</button>
            ) : (
              <button type="button" className="btn s sm2" onClick={() => check(a)}>Kiểm tra</button>
            )}
          </div>
        ))}
      </div>

      <div className="card">
        <h3>Quản lý quyền</h3>
        <div className="row">
          <div className="i">
            Quyền đọc thông báo
            <small>{apps.length ? 'Đã được cấp trên điện thoại của bạn' : 'Chưa cấp'}</small>
          </div>
          <button type="button" className="btn s sm2" onClick={() => navigate('/user/bat-dau/2')}>Mở hướng dẫn</button>
        </div>
        <div className="row">
          <div className="i">
            Ứng dụng được phép đọc
            <small>{apps.length} ứng dụng</small>
          </div>
          <button type="button" className="btn s sm2" onClick={() => navigate('/user/bat-dau/2')}>Chỉnh sửa</button>
        </div>
        <div className="row">
          <div className="i">
            Phạm vi đọc
            <small>SBF chỉ đọc số tiền, chiều tiền và thời điểm giao dịch. SBF không đọc mã OTP hay mật khẩu của bạn.</small>
          </div>
        </div>
      </div>

      <div className="card">
        <h3>Thông báo</h3>
        <div className="row">
          <div className="i">
            SBF sẽ báo cho bạn khi một khoản chi ảnh hưởng đáng kể đến kế hoạch
            <small>SBF chỉ nhắc khi tác động đủ lớn và kết quả đủ chắc chắn, để không làm phiền bạn.</small>
          </div>
          <Toggle on={settings.notifyImpact} label="Báo khi khoản chi ảnh hưởng đáng kể" onChange={(v) => setSettings({ ...settings, notifyImpact: v })} />
        </div>
        <div className="row">
          <div className="i">Nhắc bạn xác nhận những giao dịch SBF chưa chắc</div>
          <Toggle on={settings.notifyConfirm} label="Nhắc xác nhận giao dịch" onChange={(v) => setSettings({ ...settings, notifyConfirm: v })} />
        </div>
        <div className="row">
          <div className="i">Gửi cho bạn bản tóm tắt mỗi tuần</div>
          <Toggle on={settings.weekly} label="Tóm tắt mỗi tuần" onChange={(v) => setSettings({ ...settings, weekly: v })} />
        </div>
      </div>

      <div className="card">
        <div className="r">
          <h3>Cách SBF nói chuyện với bạn</h3>
          <button type="button" className="btn s sm2" onClick={() => setEditing((e) => !e)}>{editing ? 'Xong' : 'Chỉnh sửa'}</button>
        </div>
        {editing ? (
          <div className="col" style={{ gap: 16, marginTop: 12 }}>
            <div>
              <label className="l" htmlFor="snick">Bạn muốn SBF gọi bạn là gì?</label>
              <div className="in"><input id="snick" value={profile.nickname} maxLength={30} onChange={(e) => set({ nickname: e.target.value })} /></div>
            </div>
            <div>
              <label className="l">SBF nên xưng hô thế nào?</label>
              <div className="rs">{ADDRESSES.map((a) => <button key={a.id} type="button" className={`chip${profile.address === a.id ? ' k' : ''}`} onClick={() => set({ address: a.id })}>{a.id}</button>)}</div>
            </div>
            <div>
              <label className="l">Bạn thuộc nhóm tuổi nào?</label>
              <div className="rs">{AGES.map((a) => <button key={a} type="button" className={`chip${profile.age === a ? ' k' : ''}`} onClick={() => set({ age: profile.age === a ? null : a })}>{a}</button>)}</div>
            </div>
            <div>
              <label className="l">Hiện tại bạn đang là</label>
              <div className="rs">{STATUSES.map((s) => <button key={s} type="button" className={`chip${profile.status === s ? ' k' : ''}`} onClick={() => set({ status: profile.status === s ? null : s })}>{s}</button>)}</div>
            </div>
            <div>
              <label className="l">SBF nên nói chuyện thế nào?</label>
              <div className="rs">{TONES.map((t) => <button key={t.id} type="button" className={`chip${profile.tone === t.id ? ' k' : ''}`} onClick={() => set({ tone: t.id })}>{t.label}</button>)}</div>
            </div>
          </div>
        ) : (
          <>
            <div className="row"><div className="i">Cách gọi<small>{profile.nickname || 'Chưa đặt'} · xưng hô "{profile.address}"</small></div></div>
            <div className="row"><div className="i">Độ tuổi<small>{profile.age || 'Chưa chọn'}</small></div></div>
            <div className="row"><div className="i">Hiện tại<small>{profile.status || 'Chưa chọn'}</small></div></div>
            <div className="row"><div className="i">Phong cách<small>{toneLabel(profile.tone)}</small></div></div>
          </>
        )}
        <div className="row">
          <div className="i">
            Xoá thông tin này
            <small>SBF sẽ quay về cách nói chuyện mặc định. Số liệu của bạn vẫn giữ nguyên.</small>
          </div>
          <button type="button" className="btn d sm2" onClick={() => { setProfile({ ...profile, address: 'Mình – bạn', age: null, status: null, tone: 'warm' }); say('Đã xoá. SBF dùng cách nói chuyện mặc định.') }}>Xoá</button>
        </div>
      </div>

      <div className="card">
        <h3>Dữ liệu cá nhân</h3>
        <div className="row">
          <div className="i">
            Xem dữ liệu SBF đang giữ
            <small>Gồm các giao dịch đã được chuẩn hoá và mục tiêu của bạn. Nội dung thông báo gốc chỉ được giữ tạm thời để xử lý.</small>
          </div>
          <button type="button" className="btn s sm2" onClick={() => setShowData((s) => !s)}>{showData ? 'Ẩn' : 'Xem'}</button>
        </div>
        {showData && <pre className="code" style={{ maxHeight: 260, overflow: 'auto', margin: '8px 0' }}>{JSON.stringify(exportUserData(), null, 2)}</pre>}
        <div className="row">
          <div className="i">Xuất dữ liệu</div>
          <button type="button" className="btn s sm2" onClick={download}>Xuất</button>
        </div>
        <div className="row">
          <div className="i">
            Xoá toàn bộ dữ liệu của tôi
            <small>Sau khi xoá, bạn sẽ không thể khôi phục lại dữ liệu.</small>
          </div>
          <button type="button" className="btn d sm2" onClick={() => navigate('/user/tinh-huong/f6b?m=2')}>Xoá dữ liệu</button>
        </div>
        <div className="row">
          <div className="i">
            Khôi phục dữ liệu demo
            <small>Chỉ dùng khi thử: đưa dữ liệu của tài khoản này về trạng thái ban đầu.</small>
          </div>
          <button type="button" className="btn s sm2" onClick={() => { clearUserData(); say('Đã khôi phục dữ liệu ban đầu.') }}>Khôi phục</button>
        </div>
      </div>
      {toast && <div className="toastbar" role="status">{toast}</div>}
    </>
  )
}
