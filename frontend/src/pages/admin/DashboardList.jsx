// Chuyển từ SBF_Admin_Desktop_Lowfi.html (mục a5) — A5 · Danh sách Dashboard.
// Dữ liệu hiện đang để cứng trong giao diện (đúng như wireframe). Khi nối BE, thay bằng dữ liệu từ src/services.
export default function DashboardList() {
  return (
    <>
      <h2>Danh sách Dashboard</h2>
      <div className="rs">
        <div className="in" style={{ width: '360px', color: 'var(--mut)' }}>Tìm theo tên hoặc chủ sở hữu</div>
        <div className="in" style={{ width: '200px' }}>Chủ sở hữu: Tất cả ▾</div>
        <div className="in" style={{ width: '200px' }}>Chỉnh sửa: Mọi lúc ▾</div>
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
            <tr>
              <td>
                <b>Thời gian phục hồi sau khoản chi lớn</b>
              </td>
              <td>Admin A (bạn)</td>
              <td>Hôm nay 09:10</td>
              <td>
                <span className="chip">90 ngày</span>
                {' '}
                <span className="chip">Khoản chi lớn</span>
              </td>
              <td className="rs">
                <span className="btn sm2">Mở</span>
                <span className="btn t sm2">Đổi tên</span>
                <span className="btn s sm2">Tạo bản sao</span>
              </td>
            </tr>
            <tr>
              <td>
                <b>Tỷ lệ gặp độ trễ theo nhóm thu nhập</b>
              </td>
              <td>Admin A (bạn)</td>
              <td>Hôm qua 16:40</td>
              <td>
                <span className="chip">30 ngày</span>
                {' '}
                <span className="chip">Có mục tiêu</span>
              </td>
              <td className="rs">
                <span className="btn sm2">Mở</span>
                <span className="btn t sm2">Đổi tên</span>
                <span className="btn s sm2">Tạo bản sao</span>
              </td>
            </tr>
            <tr>
              <td>
                <b>Hiệu quả của gợi ý điều chỉnh</b>
              </td>
              <td>Admin B</td>
              <td>09/05 14:20</td>
              <td>
                <span className="chip">60 ngày</span>
              </td>
              <td className="rs">
                <span className="btn sm2">Mở</span>
                <span className="btn s sm2">Tạo bản sao</span>
              </td>
            </tr>
            <tr>
              <td>
                <b>Người dùng mới theo tuần</b>
              </td>
              <td>Admin C</td>
              <td>08/05 11:05</td>
              <td>
                <span className="chip">12 tuần</span>
              </td>
              <td className="rs">
                <span className="btn sm2">Mở</span>
                <span className="btn s sm2">Tạo bản sao</span>
              </td>
            </tr>
            <tr>
              <td>
                <b>So sánh người có và không có mục tiêu</b>
              </td>
              <td>Admin B</td>
              <td>04/05 17:30</td>
              <td>
                <span className="chip">90 ngày</span>
                {' '}
                <span className="chip">Có mục tiêu</span>
              </td>
              <td className="rs">
                <span className="btn sm2">Mở</span>
                <span className="btn s sm2">Tạo bản sao</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <div className="ctx dsg">Dashboard của người khác: mở và tạo bản sao được; "Đổi tên" chỉ hiện với chủ sở hữu.</div>
    </>
  )
}
