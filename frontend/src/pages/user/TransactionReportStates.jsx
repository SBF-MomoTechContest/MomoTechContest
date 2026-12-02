// Chuyển từ SBF_User_Desktop_Lowfi.html (mục f4b) — F4b · Báo cáo giao dịch — 6 tình huống khác nhau.
// Dữ liệu hiện đang để cứng trong giao diện (đúng như wireframe). Khi nối BE, thay bằng dữ liệu từ src/services.
export default function TransactionReportStates() {
  return (
    <>
      <div>
        <h2>Báo cáo giao dịch · các tình huống</h2>
        <p className="sm mut dsg">SBF tạo báo cáo cho mọi giao dịch; đây là cách màn hình đổi theo tình huống.</p>
      </div>
      <div className="g g3">
        <div className="card col">
          <div className="vn dsg">1 · Không đáng kể</div>
          <div className="ctx">Giao dịch: Khoản chi 95.000 ₫ · 11/05</div>
          <div className="when">Khi nào: khoản nhỏ, không làm đổi ngày đạt mục tiêu.</div>
          <div className="mood eq">
            <span className="lead">Yên tâm,</span>
            {' '}khoản này gần như không làm đổi kế hoạch của bạn.
          </div>
          <p className="sm mut">Khoản này đã được ghi vào lịch sử. Học phí của bạn vẫn dự kiến đạt vào giữa tháng 7.</p>
          <span className="btn s">Đã hiểu</span>
        </div>
        <div className="card col">
          <div className="vn dsg">2 · Khoản thu</div>
          <div className="ctx">Giao dịch: Khoản thu 2.000.000 ₫ · 12/05</div>
          <div className="when">Khi nào: tiền vào.</div>
          <div className="mood up">
            <span className="lead">Tuyệt vời!</span>
            {' '}Học phí có thể đạt sớm hơn khoảng từ 7 đến 10 ngày.
          </div>
          <div className="kv">
            <span>Học phí dự kiến đạt vào</span>
            <b>giữa tháng 7 → đầu tháng 7</b>
          </div>
          <p className="sm mut">Khoản thu chỉ có tác dụng từ ngày bạn nhận tiền.</p>
          <span className="chip" style={{ alignSelf: 'flex-start' }}>Độ chắc chắn: Trung bình</span>
          <span className="btn s">Xem kế hoạch</span>
        </div>
        <div className="card col">
          <div className="vn dsg">3 · Cần xác nhận</div>
          <div className="ctx">Giao dịch: Khoản chi 185.000 ₫ · 12/05 (SBF chưa chắc số tiền hoặc chiều tiền)</div>
          <div className="when">Khi nào: SBF không chắc dữ liệu. Chưa phân tích, hỏi bạn trước.</div>
          <span className="chip k" style={{ alignSelf: 'flex-start' }}>Cần xác nhận</span>
          <h4>Bạn kiểm tra giúp SBF khoản này nhé</h4>
          <p className="sm mut">SBF chưa chắc về số tiền hoặc chiều giao dịch, nên cần bạn xác nhận trước khi phân tích.</p>
          <div>
            <label className="l">Số tiền (₫)</label>
            <div className="in">185.000</div>
          </div>
          <div>
            <label className="l">Chiều giao dịch</label>
            <div className="seg">
              <span className="on">Tiền ra</span>
              <span>Tiền vào</span>
            </div>
          </div>
          <span className="btn">Xác nhận & phân tích</span>
        </div>
        <div className="card col">
          <div className="vn dsg">4 · Thiếu dữ liệu</div>
          <div className="ctx">Giao dịch: Khoản chi 1.500.000 ₫ · 12/05 · tài khoản mới, SBF mới nhận 6 giao dịch</div>
          <div className="when">Khi nào: người dùng mới, lịch sử còn ít.</div>
          <h4>SBF chưa đủ dữ liệu để so sánh với thói quen của bạn</h4>
          <p className="sm mut">Vì lịch sử còn ít nên SBF chưa đưa ra số ngày chậm. Khi có thêm giao dịch, SBF sẽ cập nhật cho bạn.</p>
          <span className="chip neg" style={{ alignSelf: 'flex-start' }}>Độ chắc chắn: Thấp</span>
          <span className="btn s">Xem lịch sử</span>
        </div>
        <div className="card col">
          <div className="vn dsg">5 · Chưa có mục tiêu</div>
          <div className="ctx">Giao dịch: Khoản chi 3.000.000 ₫ · 12/05 · bạn chưa tạo mục tiêu</div>
          <div className="when">Khi nào: bạn đã bỏ qua bước tạo mục tiêu.</div>
          <h4>Điều gì có thể xảy ra</h4>
          <p className="sm mut">Trong khoảng từ 12 đến 18 ngày tới, số tiền vào có thể chưa bù được số tiền đã chi. Thu–chi trở lại nhịp quen thuộc sau khoảng từ 5 đến 7 tuần.</p>
          <span className="btn s">Thêm mục tiêu để xem thời gian đạt mục tiêu</span>
        </div>
        <div className="card col">
          <div className="vn dsg">6 · Quen thuộc nhưng tiền còn lại đang thấp</div>
          <div className="ctx">Giao dịch: Khoản chi 800.000 ₫ · 12/05 (mức bạn hay chi)</div>
          <div className="when">Khi nào: khoản chi giống thói quen, nhưng đáng nhắc vì tiền còn lại đã thấp.</div>
          <div className="mood down">
            <span className="lead">Ôi,</span>
            {' '}chỉ chậm một chút thôi: Học phí có thể chậm khoảng từ 3 đến 4 ngày vì tiền còn lại đang thấp.
          </div>
          <span className="btn s">Điều chỉnh kế hoạch</span>
        </div>
      </div>
    </>
  )
}
