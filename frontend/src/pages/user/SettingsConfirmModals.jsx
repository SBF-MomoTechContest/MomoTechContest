import { useNavigate, useSearchParams } from 'react-router-dom'
import useUserData from '../../hooks/useUserData.js'
import { eraseAllData } from '../../services/userData.js'

// Hộp thoại xác nhận trên trang Cài đặt: ?m=1&app=<id> = ngắt kết nối một ứng dụng; ?m=2 = xoá toàn bộ dữ liệu.
export default function SettingsConfirmModals() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [connection, setConnection] = useUserData('connection')
  const close = () => navigate('/user/cai-dat')
  const app = (connection.apps || []).find((a) => a.id === params.get('app'))

  if (params.get('m') === '2') {
    return (
      <div className="ov" onClick={(e) => e.target === e.currentTarget && close()}>
        <div className="modal col">
          <h3>Xoá toàn bộ dữ liệu?</h3>
          <p className="mut">Giao dịch, mục tiêu và kết quả phân tích của bạn sẽ bị xoá vĩnh viễn và không thể khôi phục.</p>
          <div className="rs" style={{ justifyContent: 'flex-end' }}>
            <button type="button" className="btn s" onClick={close}>Huỷ</button>
            <button type="button" className="btn" onClick={() => { eraseAllData(); close() }}>Xoá vĩnh viễn</button>
          </div>
        </div>
      </div>
    )
  }
  return (
    <div className="ov" onClick={(e) => e.target === e.currentTarget && close()}>
      <div className="modal col">
        <h3>Ngắt kết nối "{app?.name || 'ứng dụng này'}"?</h3>
        <p className="mut">SBF sẽ dừng nhận dữ liệu mới từ ứng dụng này. Lịch sử đã có vẫn được giữ.</p>
        <div className="rs" style={{ justifyContent: 'flex-end' }}>
          <button type="button" className="btn s" onClick={close}>Huỷ</button>
          <button
            type="button"
            className="btn"
            onClick={() => {
              const apps = (connection.apps || []).filter((a) => a.id !== app?.id)
              setConnection({ ...connection, apps, status: apps.length ? connection.status : 'none' })
              close()
            }}
          >
            Ngắt kết nối
          </button>
        </div>
      </div>
    </div>
  )
}
