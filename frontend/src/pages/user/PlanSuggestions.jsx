// Chuyển từ SBF_User_Desktop_Lowfi.html (mục f2c) — F2c · Gợi ý điều chỉnh (MỚI).
// Dữ liệu hiện đang để cứng trong giao diện (đúng như wireframe). Khi nối BE, thay bằng dữ liệu từ src/services.
export default function PlanSuggestions() {
  return (
    <>
      <div className="r">
        <div>
          <h2>Gợi ý điều chỉnh</h2>
        </div>
        <span className="btn t">‹ Về Kế hoạch</span>
      </div>
      <div className="rs">
        <div className="in" style={{ width: '260px' }}>Mục tiêu: Học phí ▾</div>
        <div className="seg" style={{ width: '520px' }}>
          <span className="on">Tất cả</span>
          <span>Khi chi vượt dự kiến</span>
          <span>Khi chi thấp hơn dự kiến</span>
        </div>
      </div>
      <p className="sm mut">Mỗi gợi ý là một ước tính dựa trên dữ liệu SBF có. Bạn bấm “Thử phương án” để xem chi tiết.</p>
      <div className="vn neg" style={{ marginBottom: '-8px' }}>
        Khi chi vượt dự kiến{' '}
        <span className="info">
          <span className="iq">i</span>
          <span className="tip">So với mức chi thường ngày SBF quan sát được ở bạn.</span>
        </span>
      </div>
      <div className="g g2">
        <div className="card col">
          <div className="r">
            <h4>Giảm khoảng 400.000 ₫ chi tiêu không bắt buộc mỗi tháng</h4>
            <span className="chip">2 tháng</span>
          </div>
          <p className="sm mut">Độ trễ có thể còn khoảng từ 3 đến 5 ngày thay vì từ 10 đến 15 ngày.</p>
          <div className="rs">
            <span className="btn s sm2">Thử phương án</span>
            <span className="btn t sm2">Vì sao gợi ý này?</span>
          </div>
        </div>
        <div className="card col">
          <div className="r">
            <h4>Dời khoản chi sau kỳ thu nhập (khoảng 05/06)</h4>
          </div>
          <p className="sm mut">Mục tiêu có thể chậm khoảng từ 6 đến 10 ngày.</p>
          <div className="rs">
            <span className="btn s sm2">Thử phương án</span>
            <span className="btn t sm2">Vì sao gợi ý này?</span>
          </div>
        </div>
        <div className="card col">
          <div className="r">
            <h4>Giảm số tiền khoản chi còn 2.000.000 ₫</h4>
          </div>
          <p className="sm mut">Mục tiêu có thể chậm khoảng từ 7 đến 10 ngày.</p>
          <div className="rs">
            <span className="btn s sm2">Thử phương án</span>
            <span className="btn t sm2">Vì sao gợi ý này?</span>
          </div>
        </div>
        <div className="card col">
          <div className="r">
            <h4>Đổi ngày mong muốn sang giữa tháng 7</h4>
          </div>
          <p className="sm mut">Ngày mong muốn mới khớp với dự kiến hiện tại, nên mục tiêu sẽ không bị tính là chậm.</p>
          <div className="rs">
            <span className="btn s sm2">Sửa mục tiêu</span>
            <span className="btn t sm2">Vì sao gợi ý này?</span>
          </div>
        </div>
      </div>
      <div className="vn pos" style={{ marginBottom: '-8px' }}>
        Khi chi thấp hơn dự kiến{' '}
        <span className="info">
          <span className="iq">i</span>
          <span className="tip">So với mức chi thường ngày SBF quan sát được ở bạn.</span>
        </span>
      </div>
      <div className="g g2">
        <div className="card col">
          <div className="r">
            <h4>Tăng phần để dành thêm 500.000 ₫ mỗi tháng</h4>
          </div>
          <p className="sm mut">Mục tiêu có thể sớm hơn từ 3 đến 5 ngày.</p>
          <div className="rs">
            <span className="btn s sm2">Thử phương án</span>
            <span className="btn t sm2">Vì sao gợi ý này?</span>
          </div>
        </div>
        <div className="card col">
          <div className="r">
            <h4>Tạm dừng "Chuyến đi mới" để dồn cho Học phí</h4>
          </div>
          <p className="sm mut">Mục tiêu Học phí có thể sớm hơn từ 2 đến 3 ngày.</p>
          <div className="rs">
            <span className="btn s sm2">Thử phương án</span>
            <span className="btn t sm2">Vì sao gợi ý này?</span>
          </div>
        </div>
      </div>
    </>
  )
}
