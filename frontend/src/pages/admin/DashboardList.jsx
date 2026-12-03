import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import useUserData from '../../hooks/useUserData.js'
import { filterChips, relTime } from '../../mocks/dashboardMock.js'
import { getSession } from '../../services/authService.js'

// Danh sách Dashboard của cả nhóm: dashboard của bạn và những dashboard người khác đã chia sẻ.
// Mở, đổi tên (chỉ của bạn), tạo bản sao (của bất kỳ ai).
const DAY = 864e5

export default function DashboardList() {
  const navigate = useNavigate()
  const [dashboards] = useUserData('dashboards')
  const [q, setQ] = useState('')
  const [owner, setOwner] = useState('all')
  const [when, setWhen] = useState('all')
  const [now] = useState(() => Date.now())
  const me = getSession()?.identifier

  const rows = dashboards
    .filter((d) => d.saved && (d.owner_id === me || d.shared))
    .filter((d) => (owner === 'all' ? true : owner === 'mine' ? d.owner_id === me : d.owner_id !== me))
    .filter((d) => when === 'all' || now - new Date(d.updated_at) <= Number(when) * DAY)
    .filter((d) => `${d.name} ${d.owner_name}`.toLowerCase().includes(q.trim().toLowerCase()))
    .sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at))

  return (
    <>
      <h2>Danh sách Dashboard</h2>
      <div className="rs">
        <div className="in" style={{ width: '360px' }}>
          <input placeholder="Tìm theo tên hoặc chủ sở hữu" aria-label="Tìm theo tên hoặc chủ sở hữu" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <div className="in" style={{ width: '220px' }}>
          <select aria-label="Chủ sở hữu" value={owner} onChange={(e) => setOwner(e.target.value)}>
            <option value="all">Chủ sở hữu: Tất cả</option>
            <option value="mine">Chủ sở hữu: Của tôi</option>
            <option value="others">Chủ sở hữu: Người khác</option>
          </select>
        </div>
        <div className="in" style={{ width: '220px' }}>
          <select aria-label="Chỉnh sửa" value={when} onChange={(e) => setWhen(e.target.value)}>
            <option value="all">Chỉnh sửa: Mọi lúc</option>
            <option value="7">Chỉnh sửa: 7 ngày qua</option>
            <option value="30">Chỉnh sửa: 30 ngày qua</option>
          </select>
        </div>
      </div>
      <div className="card" style={{ padding: '8px 16px' }}>
        <table className="tbl">
          <thead>
            <tr>
              <th style={{ width: '32%' }}>Tên dashboard</th>
              <th>Chủ sở hữu</th>
              <th>Chỉnh sửa lần cuối</th>
              <th>Bộ lọc đã lưu</th>
              <th style={{ width: '260px' }}>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((d) => {
              const mine = d.owner_id === me
              return (
                <tr key={d.id}>
                  <td><b>{d.name}</b></td>
                  <td>{mine ? `${d.owner_name} (bạn)` : d.owner_name}</td>
                  <td>{relTime(d.updated_at)}</td>
                  <td>{filterChips(d).map((c) => <span className="chip" key={c} style={{ marginRight: 6 }}>{c}</span>)}</td>
                  <td className="rs">
                    <button type="button" className="btn sm2" onClick={() => navigate(`/admin/tao-dashboard/ket-qua?d=${d.id}`)}>Mở</button>
                    {mine && <button type="button" className="btn t sm2" onClick={() => navigate(`/admin/tinh-huong/a5b?m=1&d=${d.id}`)}>Đổi tên</button>}
                    <button type="button" className="btn s sm2" onClick={() => navigate(`/admin/tinh-huong/a5b?m=2&d=${d.id}`)}>Tạo bản sao</button>
                  </td>
                </tr>
              )
            })}
            {!rows.length && (
              <tr><td colSpan={5} style={{ textAlign: 'center', padding: 24 }} className="mut">Không có dashboard nào phù hợp với bộ lọc của bạn.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  )
}
