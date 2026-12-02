// Chuyển từ SBF_Admin_Desktop_Lowfi.html (mục a3b) — A3b · Lưu dashboard.
// Dữ liệu hiện đang để cứng trong giao diện (đúng như wireframe). Khi nối BE, thay bằng dữ liệu từ src/services.
export default function SaveDashboardModal() {
  return (
    <>
      <div className="fade col">
        <h2>Thời gian phục hồi sau khoản chi lớn</h2>
        <div className="ph" style={{ height: '300px' }}>…</div>
      </div>
      <div className="ov">
        <div className="modal col" style={{ gap: '14px' }}>
          <div className="r">
            <h3>Lưu dashboard</h3>
            <span className="sm">✕</span>
          </div>
          <div>
            <label className="l">Tên dashboard</label>
            <div className="in e">Thời gian phục hồi sau khoản chi lớn</div>
          </div>
          <div>
            <label className="l">Mô tả (tuỳ chọn)</label>
            <div className="in" style={{ color: 'var(--mut)' }}>Thêm mô tả ngắn…</div>
          </div>
          <div className="r">
            <div>
              Lưu cả bộ lọc hiện tại
              <p className="sm mut">90 ngày · khoản chi lớn · mốc 60 ngày</p>
            </div>
            <span className="tg"></span>
          </div>
          <div className="r">
            <div>
              Chia sẻ với nhóm
              <p className="sm mut">Mọi người trong nhóm có thể xem và tạo bản sao dashboard này.</p>
            </div>
            <span className="tg off"></span>
          </div>
          <div className="rs" style={{ justifyContent: 'flex-end' }}>
            <span className="btn s">Huỷ</span>
            <span className="btn">Lưu</span>
          </div>
        </div>
      </div>
    </>
  )
}
