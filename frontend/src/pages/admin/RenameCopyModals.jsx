// Chuyển từ SBF_Admin_Desktop_Lowfi.html (mục a5b) — A5b · Đổi tên và Tạo bản sao.
// Dữ liệu hiện đang để cứng trong giao diện (đúng như wireframe). Khi nối BE, thay bằng dữ liệu từ src/services.
export default function RenameCopyModals() {
  return (
    <>
      <div className="fade col">
        <h2>Danh sách Dashboard</h2>
        <div className="ph" style={{ height: '320px' }}>…</div>
      </div>
      <div className="ov" style={{ gap: '28px' }}>
        <div className="modal col">
          <h3>Đổi tên</h3>
          <div>
            <label className="l">Tên mới</label>
            <div className="in e">Phục hồi sau khoản chi lớn (90 ngày)</div>
          </div>
          <div className="rs" style={{ justifyContent: 'flex-end' }}>
            <span className="btn s">Huỷ</span>
            <span className="btn">Lưu</span>
          </div>
        </div>
        <div className="modal col">
          <h3>Tạo bản sao</h3>
          <div>
            <label className="l">Tên bản sao</label>
            <div className="in e">Bản sao của Hiệu quả của gợi ý điều chỉnh</div>
          </div>
          <div className="r">
            <span>Giữ bộ lọc đã lưu</span>
            <span className="tg"></span>
          </div>
          <div className="rs" style={{ justifyContent: 'flex-end' }}>
            <span className="btn s">Huỷ</span>
            <span className="btn">Tạo bản sao</span>
          </div>
        </div>
      </div>
    </>
  )
}
