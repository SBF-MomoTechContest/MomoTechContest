import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import useUserData from '../../hooks/useUserData.js'
import { filterChips, relTime } from '../../mocks/dashboardMock.js'
import { getSession } from '../../services/authService.js'

// Dashboard đã lưu: của riêng bạn. Tìm theo tên, sắp xếp, mở, đổi tên.
export default function SavedDashboards() {
  const navigate = useNavigate()
  const [dashboards] = useUserData('dashboards')
  const [q, setQ] = useState('')
  const [sort, setSort] = useState('recent')
  const me = getSession()?.identifier

  const mine = dashboards
    .filter((d) => d.saved && d.owner_id === me && d.name.toLowerCase().includes(q.trim().toLowerCase()))
    .sort((a, b) => (sort === 'name' ? a.name.localeCompare(b.name, 'vi') : new Date(b.updated_at) - new Date(a.updated_at)))

  return (
    <>
      <div className="r">
        <h2>Dashboard đã lưu</h2>
        <button type="button" className="btn" onClick={() => navigate('/admin/tao-dashboard')}>+ Tạo dashboard</button>
      </div>
      <div className="rs">
        <div className="in" style={{ width: '360px' }}>
          <input placeholder="Tìm theo tên" aria-label="Tìm theo tên" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <div className="in" style={{ width: '260px' }}>
          <select aria-label="Sắp xếp" value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="recent">Sắp xếp: Mới chỉnh sửa</option>
            <option value="name">Sắp xếp: Tên A đến Z</option>
          </select>
        </div>
      </div>
      {!mine.length && (
        <div className="card f col" style={{ alignItems: 'center', textAlign: 'center', padding: '40px 24px' }}>
          <h4>{q ? 'Không có dashboard nào khớp với tên bạn tìm' : 'Chưa có dashboard nào'}</h4>
          <p className="sm mut">{q ? 'Bạn thử tìm bằng từ khoá khác nhé.' : 'Đặt câu hỏi đầu tiên để SBF dựng dashboard cho bạn.'}</p>
          {!q && <button type="button" className="btn" onClick={() => navigate('/admin/tao-dashboard')}>Tạo dashboard</button>}
        </div>
      )}
      <div className="g g3">
        {mine.map((d) => (
          <div className="card col" key={d.id}>
            <div className="ph" style={{ height: '130px' }}>Ảnh xem trước</div>
            <h4>{d.name}</h4>
            <div className="rs">{filterChips(d).map((c) => <span className="chip" key={c}>{c}</span>)}</div>
            <p className="sm mut">Chỉnh sửa lần cuối: {relTime(d.updated_at)}</p>
            <div className="rs">
              <button type="button" className="btn sm2" onClick={() => navigate(`/admin/tao-dashboard/ket-qua?d=${d.id}`)}>Mở</button>
              <button type="button" className="btn t sm2" onClick={() => navigate(`/admin/tinh-huong/a5b?m=1&d=${d.id}&from=da-luu`)}>Đổi tên</button>
            </div>
          </div>
        ))}
        {mine.length > 0 && (
          <button type="button" className="card col" style={{ alignItems: 'center', justifyContent: 'center', textAlign: 'center', borderStyle: 'dashed', cursor: 'pointer', font: 'inherit', color: 'inherit' }} onClick={() => navigate('/admin/tao-dashboard')}>
            <h4>+ Dashboard mới</h4>
          </button>
        )}
      </div>
    </>
  )
}
