// Chuyển từ SBF_Admin_Desktop_Lowfi.html (mục a4) — A4 · Dashboard đã lưu.
// Dữ liệu hiện đang để cứng trong giao diện (đúng như wireframe). Khi nối BE, thay bằng dữ liệu từ src/services.
export default function SavedDashboards() {
  return (
    <>
      <div className="r">
        <h2>Dashboard đã lưu</h2>
        <span className="btn">+ Tạo dashboard</span>
      </div>
      <div className="rs">
        <div className="in" style={{ width: '360px', color: 'var(--mut)' }}>Tìm theo tên</div>
        <div className="in" style={{ width: '240px' }}>Sắp xếp: Mới chỉnh sửa ▾</div>
      </div>
      <div className="g g3">
        <div className="card col">
          <div className="ph" style={{ height: '130px' }}>Ảnh xem trước</div>
          <h4>Thời gian phục hồi sau khoản chi lớn</h4>
          <div className="rs">
            <span className="chip">90 ngày gần nhất</span>
            <span className="chip">Khoản chi lớn</span>
          </div>
          <p className="sm mut">Chỉnh sửa lần cuối: hôm nay 09:10</p>
          <div className="rs">
            <span className="btn sm2">Mở</span>
            <span className="btn t sm2">Đổi tên</span>
          </div>
        </div>
        <div className="card col">
          <div className="ph" style={{ height: '130px' }}>Ảnh xem trước</div>
          <h4>Tỷ lệ gặp độ trễ theo nhóm thu nhập</h4>
          <div className="rs">
            <span className="chip">30 ngày gần nhất</span>
            <span className="chip">Có mục tiêu</span>
          </div>
          <p className="sm mut">Chỉnh sửa lần cuối: hôm qua 16:40</p>
          <div className="rs">
            <span className="btn sm2">Mở</span>
            <span className="btn t sm2">Đổi tên</span>
          </div>
        </div>
        <div className="card col">
          <div className="ph" style={{ height: '130px' }}>Ảnh xem trước</div>
          <h4>Số người thử khoản chi theo tuần</h4>
          <div className="rs">
            <span className="chip">12 tuần</span>
          </div>
          <p className="sm mut">Chỉnh sửa lần cuối: 08/05</p>
          <div className="rs">
            <span className="btn sm2">Mở</span>
            <span className="btn t sm2">Đổi tên</span>
          </div>
        </div>
        <div className="card col">
          <div className="ph" style={{ height: '130px' }}>Ảnh xem trước</div>
          <h4>Người mất trên 60 ngày theo quy mô khoản chi</h4>
          <div className="rs">
            <span className="chip">90 ngày gần nhất</span>
            <span className="chip">Mốc 60 ngày</span>
          </div>
          <p className="sm mut">Chỉnh sửa lần cuối: 02/05</p>
          <div className="rs">
            <span className="btn sm2">Mở</span>
            <span className="btn t sm2">Đổi tên</span>
          </div>
        </div>
        <div className="card col" style={{ alignItems: 'center', justifyContent: 'center', textAlign: 'center', borderStyle: 'dashed' }}>
          <h4>+ Dashboard mới</h4>
        </div>
      </div>
      <div className="ctx dsg">Khi chưa có dashboard nào: "Chưa có dashboard nào. Đặt câu hỏi đầu tiên." + nút [Tạo dashboard].</div>
    </>
  )
}
