// Chuyển từ SBF_User_Desktop_Lowfi.html (mục f2b) — F2b · Kế hoạch — Thêm / sửa mục tiêu (modal).
// Dữ liệu hiện đang để cứng trong giao diện (đúng như wireframe). Khi nối BE, thay bằng dữ liệu từ src/services.
export default function PlanGoalModal() {
  return (
    <>
      <div className="fade col">
        <h2>Kế hoạch</h2>
        <div className="ph" style={{ height: '260px' }}>Nội dung Kế hoạch (mờ)</div>
      </div>
      <div className="ov">
        <div className="modal col" style={{ gap: '14px' }}>
          <div className="r">
            <h3>Một mục tiêu mới</h3>
            <span className="sm">✕</span>
          </div>
          <div>
            <label className="l">Tên mục tiêu</label>
            <div className="in e">Học phí</div>
          </div>
          <div>
            <label className="l">Số tiền mục tiêu (₫)</label>
            <div className="in">12.000.000</div>
          </div>
          <div>
            <label className="l">Bạn đã để dành (₫)</label>
            <div className="in">7.800.000</div>
            <p className="sm mut" style={{ marginTop: '4px' }}>Đây là số tiền bạn tự nhập. SBF không chuyển hay giữ tiền thay bạn.</p>
          </div>
          <div>
            <label className="l">Ngày mong muốn</label>
            <div className="in">
              30/06{' '}
              <span className="ic"></span>
            </div>
          </div>
          <div className="r">
            <span>Đặt làm mục tiêu ưu tiên</span>
            <span className="tg"></span>
          </div>
          <div className="note">Lỗi mẫu: "Số tiền đã để dành không thể lớn hơn số tiền mục tiêu. Bạn kiểm tra lại giúp SBF nhé."</div>
          <div className="rs" style={{ justifyContent: 'flex-end' }}>
            <span className="btn s">Huỷ</span>
            <span className="btn">Lưu mục tiêu</span>
          </div>
        </div>
      </div>
    </>
  )
}
