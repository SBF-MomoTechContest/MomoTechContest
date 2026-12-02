// Chuyển từ SBF_User_Desktop_Lowfi.html (mục f5d) — F5d · Thử nhiều khoản cùng lúc — hướng phát triển.
// Dữ liệu hiện đang để cứng trong giao diện (đúng như wireframe). Khi nối BE, thay bằng dữ liệu từ src/services.
export default function TryMulti() {
  return (
    <>
      <div className="r">
        <div>
          <h2>Thử khoản chi/thu</h2>
        </div>
        <span className="chip">Kịch bản giả định</span>
      </div>
      <div className="g" style={{ gridTemplateColumns: '440px 1fr', alignItems: 'start' }}>
        <div className="card col" style={{ gap: '14px' }}>
          <h4>
            Các khoản bạn muốn thử (2/3){' '}
            <span className="chip">Hướng phát triển</span>
          </h4>
          <div className="card f col" style={{ gap: '10px' }}>
            <div className="r">
              <b>Khoản 1</b>
              <span className="sm">✕ Xoá</span>
            </div>
            <div className="seg">
              <span className="on">Khoản chi</span>
              <span>Khoản thu</span>
            </div>
            <div className="g g2" style={{ gap: '12px' }}>
              <div className="in">2.000.000 ₫</div>
              <div className="in">
                20/05{' '}
                <span className="ic"></span>
              </div>
            </div>
          </div>
          <div className="card f col" style={{ gap: '10px' }}>
            <div className="r">
              <b>Khoản 2</b>
              <span className="sm">✕ Xoá</span>
            </div>
            <div className="seg">
              <span>Khoản chi</span>
              <span className="on">Khoản thu</span>
            </div>
            <div className="g g2" style={{ gap: '12px' }}>
              <div className="in">1.500.000 ₫</div>
              <div className="in">
                25/05{' '}
                <span className="ic"></span>
              </div>
            </div>
          </div>
          <span className="btn s w">+ Thêm khoản khác (còn 1)</span>
          <div>
            <label className="l">So sánh với mục tiêu</label>
            <div className="in">Học phí (ưu tiên) ▾</div>
          </div>
          <span className="btn w">Xem tác động chung</span>
          <p className="sm mut">Đây chỉ là kịch bản thử, sẽ không được ghi vào lịch sử giao dịch của bạn.</p>
        </div>
        <div className="col" style={{ gap: '24px' }}>
          <div className="mood down">
            <span className="lead">Ôi,</span>
            {' '}chỉ chậm một chút thôi: tính chung cả hai khoản, Học phí có thể chậm thêm khoảng từ 2 đến 3 ngày.
          </div>
          <div className="g g2">
            <div className="card f col">
              <h3>Giữ nguyên kế hoạch</h3>
              <div className="kv">
                <span>Học phí dự kiến đạt vào</span>
                <b>giữa tháng 7</b>
              </div>
              <div className="kv">
                <span>Tiền dự kiến còn lại vào 25/05</span>
                <b>từ 4,0 đến 4,8 triệu ₫</b>
              </div>
            </div>
            <div className="card col selcard">
              <h3>Có cả 2 khoản</h3>
              <div className="kv">
                <span>Học phí dự kiến đạt vào</span>
                <b className="rd">giữa tháng 7 (muộn hơn một chút)</b>
              </div>
              <div className="kv">
                <span>Tiền dự kiến còn lại vào 25/05</span>
                <b>từ 3,5 đến 4,3 triệu ₫</b>
              </div>
            </div>
          </div>
          <div className="card">
            <h3>Tính chung hai khoản</h3>
            <p>
              Chi 2.000.000 ₫ (20/05) và thu 1.500.000 ₫ (25/05): tổng cộng bạn chi nhiều hơn thu{' '}
              <b className="neg">500.000 ₫</b>
              . Khoản có tác động lớn nhất là khoản chi 2.000.000 ₫ vào 20/05.
            </p>
            <div className="ph" style={{ height: '150px', marginTop: '10px' }}>Hai dải khoảng theo thời gian: giữ nguyên vs có cả 2 khoản · đánh dấu 20/05 và 25/05</div>
          </div>
          <div className="card f">
            <p>
              <b>Độ chắc chắn: thấp hơn bình thường</b>
              , vì khi có nhiều khoản, kết quả dễ thay đổi theo thứ tự và ngày chi/thu
            </p>
          </div>
          <div className="card">
            <h3>Bạn có thể cân nhắc</h3>
            <div className="rs" style={{ marginTop: '8px' }}>
              <span className="btn s">Đổi ngày một khoản</span>
              <span className="btn s">Bỏ bớt một khoản</span>
              <span className="btn s">Đổi số tiền</span>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
