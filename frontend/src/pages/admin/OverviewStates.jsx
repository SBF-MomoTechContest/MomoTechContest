// Chuyển từ SBF_Admin_Desktop_Lowfi.html (mục a1b) — A1b · Tổng quan — trạng thái đặc biệt.
// Dữ liệu hiện đang để cứng trong giao diện (đúng như wireframe). Khi nối BE, thay bằng dữ liệu từ src/services.
export default function OverviewStates() {
  return (
    <>
      <div className="r">
        <h2>Tổng quan</h2>
        <div className="in" style={{ width: '200px' }}>30 ngày gần nhất ▾</div>
      </div>
      <div className="g g3">
        <div className="card col">
          <div className="vn dsg">1 · Đang tải</div>
          <div className="ctx dsg">Bạn vừa đổi sang "90 ngày gần nhất".</div>
          <div className="g g2">
            <div className="ph" style={{ height: '80px' }}>…</div>
            <div className="ph" style={{ height: '80px' }}>…</div>
          </div>
          <div className="ph" style={{ height: '140px' }}>…</div>
        </div>
        <div className="card col">
          <div className="vn dsg">2 · Nhóm quá nhỏ</div>
          <div className="ctx dsg">Bạn lọc nhóm "Thu nhập trên 50 triệu" trong 7 ngày.</div>
          <h4>Nhóm này chưa đủ lớn để hiển thị</h4>
          <p className="sm mut">Nhóm chỉ có 32 người, thấp hơn mức tối thiểu 50 người. SBF làm vậy để bảo vệ quyền riêng tư của người dùng.</p>
          <div className="rs">
            <span className="btn s sm2">Mở rộng thời gian</span>
            <span className="btn t sm2">Bỏ bộ lọc nhóm</span>
          </div>
        </div>
        <div className="card col">
          <div className="vn dsg">3 · Lỗi tải</div>
          <div className="ctx dsg">Hệ thống dữ liệu không phản hồi.</div>
          <h4>SBF chưa tải được số liệu</h4>
          <p className="sm mut">Các bộ lọc bạn chọn vẫn được giữ nguyên. Bạn thử lại sau ít phút nhé.</p>
          <span className="btn s sm2" style={{ alignSelf: 'flex-start' }}>Thử lại</span>
        </div>
      </div>
    </>
  )
}
