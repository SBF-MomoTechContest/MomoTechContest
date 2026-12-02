// Chuyển từ SBF_User_Desktop_Lowfi.html (mục f5c) — F5c · Thử khoản chi/thu — các tình huống khác.
// Dữ liệu hiện đang để cứng trong giao diện (đúng như wireframe). Khi nối BE, thay bằng dữ liệu từ src/services.
export default function TryStates() {
  return (
    <>
      <div>
        <h2>Thử khoản chi/thu · các tình huống</h2>
        <p className="sm mut dsg">Cùng màn kết quả, nội dung đổi theo khoản bạn thử và dữ liệu hiện có.</p>
      </div>
      <div className="g g3">
        <div className="card col">
          <div className="vn dsg">1 · Khoản thu (sớm hơn)</div>
          <div className="ctx">Bạn thử: Khoản thu 1.500.000 ₫ vào 20/05 · Mục tiêu: Học phí</div>
          <div className="mood up">
            <span className="lead">Tuyệt vời!</span>
            {' '}Khoản thu này có thể giúp Học phí đạt sớm hơn khoảng từ 5 đến 8 ngày.
          </div>
          <div className="kv">
            <span>Học phí dự kiến đạt vào (giữ nguyên)</span>
            <b>giữa tháng 7</b>
          </div>
          <div className="kv">
            <span>Học phí dự kiến đạt vào (có khoản thu)</span>
            <b className="pos">đầu tháng 7</b>
          </div>
          <p className="sm mut">Khoản thu chỉ có tác dụng từ ngày bạn nhận tiền.</p>
        </div>
        <div className="card col">
          <div className="vn dsg">2 · Gần như không đổi</div>
          <div className="ctx">Bạn thử: Khoản chi 200.000 ₫ vào 20/05 · Mục tiêu: Học phí</div>
          <div className="mood eq">
            <span className="lead">Yên tâm,</span>
            {' '}khoản này gần như không làm đổi kế hoạch của bạn.
          </div>
          <div className="kv">
            <span>Học phí dự kiến đạt vào (giữ nguyên)</span>
            <b>giữa tháng 7</b>
          </div>
          <div className="kv">
            <span>Học phí dự kiến đạt vào (có khoản chi)</span>
            <b>giữa tháng 7</b>
          </div>
        </div>
        <div className="card col">
          <div className="vn dsg">3 · Chậm nhẹ</div>
          <div className="ctx">Bạn thử: Khoản chi 500.000 ₫ vào 20/05 · Mục tiêu: Học phí</div>
          <div className="mood down">
            <span className="lead">Ôi,</span>
            {' '}chỉ chậm một chút thôi: Học phí có thể chậm khoảng từ 2 đến 3 ngày.
          </div>
          <div className="kv">
            <span>Học phí dự kiến đạt vào (giữ nguyên)</span>
            <b>giữa tháng 7</b>
          </div>
          <div className="kv">
            <span>Học phí dự kiến đạt vào (có khoản chi)</span>
            <b>giữa tháng 7</b>
          </div>
        </div>
        <div className="card col">
          <div className="vn dsg">4 · Đang tính</div>
          <div className="ctx">Bạn vừa bấm "Xem tác động" cho: Khoản chi 2.000.000 ₫ vào 20/05</div>
          <div className="sk" style={{ width: '60%' }}></div>
          <div className="g g2">
            <div className="ph" style={{ height: '90px' }}>…</div>
            <div className="ph" style={{ height: '90px' }}>…</div>
          </div>
          <div className="sk"></div>
          <div className="sk" style={{ width: '80%' }}></div>
          <p className="sm mut">SBF đang so sánh kế hoạch của bạn khi có và không có khoản chi này…</p>
        </div>
        <div className="card col">
          <div className="vn dsg">5 · Lỗi tính toán</div>
          <div className="ctx">Bạn thử: Khoản chi 2.000.000 ₫ vào 20/05 · hệ thống không trả được kết quả</div>
          <h4>SBF chưa tính được kịch bản này</h4>
          <p className="sm mut">Dữ liệu bạn vừa nhập vẫn còn nguyên. Bạn thử lại sau ít phút nhé.</p>
          <span className="btn s">Thử lại</span>
        </div>
        <div className="card col">
          <div className="vn dsg">6 · Chưa đủ lịch sử</div>
          <div className="ctx">Tình huống: tài khoản mới, SBF mới nhận 6 giao dịch. Bạn thử khoản chi 2.000.000 ₫ vào 20/05.</div>
          <h4>SBF đang làm quen với nhịp chi tiêu của bạn</h4>
          <p className="sm mut">SBF cần thêm một chút dữ liệu mới so sánh được hai kịch bản này.</p>
          <span className="btn s">Xem lịch sử</span>
        </div>
        <div className="card col">
          <div className="vn dsg">7 · Chưa có mục tiêu</div>
          <div className="ctx">Bạn thử: Khoản chi 2.000.000 ₫ vào 20/05 · bạn chưa tạo mục tiêu nào</div>
          <h4>Tác động lên tiền dự kiến còn lại</h4>
          <div className="kv">
            <span>Vào 20/05, giữ nguyên</span>
            <b>từ 3,6 đến 4,4 triệu ₫</b>
          </div>
          <div className="kv">
            <span>Vào 20/05, có khoản chi</span>
            <b className="neg">từ 1,6 đến 2,4 triệu ₫</b>
          </div>
          <p className="sm mut">Thêm mục tiêu để xem thời gian đạt mục tiêu thay đổi thế nào.</p>
          <span className="btn s">Thêm mục tiêu</span>
        </div>
        <div className="card col">
          <div className="vn dsg">8 · Đầu vào không hợp lệ</div>
          <div className="ctx">Bạn nhập: số tiền 0 ₫ và ngày 10/05 (đã qua)</div>
          <div>
            <label className="l">Số tiền (₫)</label>
            <div className="in e">0</div>
          </div>
          <div>
            <label className="l">Thời điểm dự kiến</label>
            <div className="in">
              10/05{' '}
              <span className="ic"></span>
            </div>
          </div>
          <p className="sm err">
            <b>Bạn nhập số tiền từ 1 đến 1.000.000.000 ₫ và chọn ngày từ hôm nay trở đi nhé.</b>
          </p>
        </div>
      </div>
    </>
  )
}
