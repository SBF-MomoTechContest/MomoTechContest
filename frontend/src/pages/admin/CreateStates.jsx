// Chuyển từ SBF_Admin_Desktop_Lowfi.html (mục a2c) — A2c · Tạo dashboard — các tình huống.
// Dữ liệu hiện đang để cứng trong giao diện (đúng như wireframe). Khi nối BE, thay bằng dữ liệu từ src/services.
export default function CreateStates() {
  return (
    <>
      <h2>Tạo dashboard</h2>
      <div className="g g3">
        <div className="card col">
          <div className="vn dsg">1 · Câu hỏi còn thiếu</div>
          <div className="ctx dsg">Bạn hỏi: "Nhóm nào hay bị ảnh hưởng nhiều nhất?"</div>
          <h4>Bạn muốn đo “mức ảnh hưởng” bằng chỉ số nào?</h4>
          <p className="sm mut">Bạn chọn một chỉ số, SBF sẽ dựng dashboard ngay.</p>
          <div className="rs">
            <span className="chip">Độ trễ mục tiêu</span>
            <span className="chip">Thời gian phục hồi</span>
            <span className="chip">Tỷ lệ gặp độ trễ</span>
          </div>
        </div>
        <div className="card col">
          <div className="vn dsg">2 · Nhóm quá nhỏ</div>
          <div className="ctx dsg">Nhóm "Thu nhập trên 50 triệu, mục tiêu du học": 32 người.</div>
          <h4>Nhóm này chưa đủ lớn để hiển thị</h4>
          <p className="sm mut">Nhóm chỉ có 32 người, thấp hơn mức tối thiểu 50 người. SBF làm vậy để bảo vệ quyền riêng tư của người dùng.</p>
          <div className="rs">
            <span className="btn s sm2">Gộp nhóm lân cận</span>
            <span className="btn t sm2">Mở rộng thời gian</span>
          </div>
        </div>
        <div className="card col">
          <div className="vn dsg">3 · Yêu cầu không được phép</div>
          <div className="ctx dsg">Bạn hỏi: "Xoá các tài khoản chi tiêu bất thường".</div>
          <h4>SBF chỉ có thể xem số liệu tổng hợp</h4>
          <p className="sm mut">Dashboard không thể sửa, xoá hay tác động lên tài khoản của người dùng. Bạn thử đặt lại câu hỏi nhé.</p>
          <span className="btn s sm2" style={{ alignSelf: 'flex-start' }}>Đặt lại câu hỏi</span>
        </div>
        <div className="card col">
          <div className="vn dsg">4 · Chưa có chỉ số</div>
          <div className="ctx dsg">Bạn hỏi: "Người dùng chi nhiều nhất cho mục đích nào?"</div>
          <h4>SBF chưa có chỉ số về mục đích chi tiêu</h4>
          <p className="sm mut">SBF không ghi nhận người dùng chi tiền cho mục đích gì. Bạn có thể thử các chỉ số gần nhất:</p>
          <div className="rs">
            <span className="chip">Quy mô khoản chi</span>
            <span className="chip">Thời điểm chi</span>
          </div>
        </div>
        <div className="card col">
          <div className="vn dsg">5 · Truy vấn quá lớn</div>
          <div className="ctx dsg">Bạn hỏi toàn bộ giao dịch trong 3 năm theo từng ngày.</div>
          <h4>Câu hỏi này hơi lớn so với giới hạn truy vấn</h4>
          <p className="sm mut">Bạn thử thu hẹp khoảng thời gian hoặc nhóm người dùng để SBF trả kết quả nhanh hơn nhé.</p>
          <span className="btn s sm2" style={{ alignSelf: 'flex-start' }}>Thu hẹp thời gian</span>
        </div>
        <div className="card col">
          <div className="vn dsg">6 · Đang dựng</div>
          <div className="ctx dsg">Bạn vừa bấm "Dựng dashboard".</div>
          <div className="ph" style={{ height: '90px' }}>…</div>
          <div className="bar">
            <i style={{ width: '55%' }}></i>
          </div>
          <p className="sm mut">SBF đang dựng dashboard cho bạn…</p>
        </div>
      </div>
    </>
  )
}
