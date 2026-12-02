// Chuyển từ SBF_User_Desktop_Lowfi.html (mục f6b) — F6b · Cài đặt — xác nhận ngắt kết nối / xoá dữ liệu.
// Dữ liệu hiện đang để cứng trong giao diện (đúng như wireframe). Khi nối BE, thay bằng dữ liệu từ src/services.
export default function SettingsConfirmModals() {
  return (
    <>
      <div className="fade col">
        <h2>Cài đặt</h2>
        <div className="ph" style={{ height: '300px' }}>Nội dung Cài đặt (mờ)</div>
      </div>
      <div className="ov" style={{ gap: '32px' }}>
        <div className="modal col">
          <h3>Ngắt kết nối "Ứng dụng thanh toán 1"?</h3>
          <p className="mut">SBF sẽ dừng nhận dữ liệu mới từ ứng dụng này. Lịch sử đã có vẫn được giữ.</p>
          <div className="rs" style={{ justifyContent: 'flex-end' }}>
            <span className="btn s">Huỷ</span>
            <span className="btn">Ngắt kết nối</span>
          </div>
        </div>
        <div className="modal col">
          <h3>Xoá toàn bộ dữ liệu?</h3>
          <p className="mut">Giao dịch, mục tiêu và kết quả phân tích của bạn sẽ bị xoá vĩnh viễn và không thể khôi phục.</p>
          <div className="rs" style={{ justifyContent: 'flex-end' }}>
            <span className="btn s">Huỷ</span>
            <span className="btn">Xoá vĩnh viễn</span>
          </div>
        </div>
      </div>
    </>
  )
}
