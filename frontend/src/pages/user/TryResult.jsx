// Chuyển từ SBF_User_Desktop_Lowfi.html (mục f5b) — F5b · Thử khoản chi/thu — kết quả.
// Dữ liệu hiện đang để cứng trong giao diện (đúng như wireframe). Khi nối BE, thay bằng dữ liệu từ src/services.
export default function TryResult() {
  return (
    <>
      <div className="r">
        <h2>Thử khoản chi/thu</h2>
        <span className="chip">Kịch bản giả định</span>
      </div>
      <div className="g" style={{ gridTemplateColumns: '340px 1fr', alignItems: 'start' }}>
        <div className="card col" style={{ gap: '14px' }}>
          <div className="seg">
            <span className="on">Khoản chi</span>
            <span>Khoản thu</span>
          </div>
          <div>
            <label className="l">Số tiền (₫)</label>
            <div className="in">2.000.000</div>
          </div>
          <div>
            <label className="l">Thời điểm</label>
            <div className="in">20/05</div>
          </div>
          <div>
            <label className="l">Mục tiêu</label>
            <div className="in">Học phí ▾</div>
          </div>
          <span className="btn w">Cập nhật kết quả</span>
        </div>
        <div className="col" style={{ gap: '24px' }}>
          <div className="mood down">
            <span className="lead">Ôi không,</span>
            {' '}với khoản chi 2.000.000 ₫ vào 20/05, Học phí có thể chậm thêm khoảng từ 7 đến 10 ngày. Bạn có thể thử các phương án bên dưới.
          </div>
          <div className="g g2">
            <div className="card f col">
              <h3>Giữ nguyên kế hoạch</h3>
              <div>
                <span className="sm mut">Học phí dự kiến đạt vào</span>
                <div className="num m" title="Từ 10/07 đến 15/07">Giữa tháng 7</div>
              </div>
              <div>
                <span className="sm mut">
                  Tiền dự kiến còn lại vào 20/05{' '}
                  <span className="info">
                    <span className="iq">i</span>
                    <span className="tip">Số tiền SBF ước tính bạn còn dùng được đến kỳ thu nhập tiếp theo. Không phải số dư tài khoản.</span>
                  </span>
                </span>
                <p>
                  <b>Từ 3,6 đến 4,4 triệu ₫</b>
                </p>
              </div>
              <div>
                <span className="sm mut">
                  Thời gian phục hồi{' '}
                  <span className="info">
                    <span className="iq">i</span>
                    <span className="tip">Phục hồi: khi thu–chi trở lại nhịp quen thuộc.</span>
                  </span>
                </span>
                <p>—</p>
              </div>
            </div>
            <div className="card col selcard">
              <h3>Có khoản chi 2.000.000 ₫</h3>
              <div>
                <span className="sm mut">Học phí dự kiến đạt vào</span>
                <div className="num m rd" title="Từ 17/07 đến 25/07">Cuối tháng 7</div>
                <span className="chip neg">Chậm thêm khoảng từ 7 đến 10 ngày</span>
              </div>
              <div>
                <span className="sm mut">Tiền dự kiến còn lại vào 20/05</span>
                <p>
                  <b className="neg">Từ 1,6 đến 2,4 triệu ₫</b>
                </p>
              </div>
              <div>
                <span className="sm mut">
                  Thời gian phục hồi{' '}
                  <span className="info">
                    <span className="iq">i</span>
                    <span className="tip">Phục hồi: khi thu–chi trở lại nhịp quen thuộc.</span>
                  </span>
                </span>
                <p>Khoảng từ 3 đến 5 tuần</p>
              </div>
            </div>
          </div>
          <div className="card">
            <div className="r">
              <h3>Tiền dự kiến còn lại theo thời gian</h3>
              <span className="chip">Độ chắc chắn: Trung bình</span>
              {' '}
              <span className="info">
                <span className="iq">i</span>
                <span className="tip">Mức tin cậy của ước lượng, tuỳ lượng dữ liệu SBF có về bạn.</span>
              </span>
            </div>
            <div className="ph" style={{ height: '170px', marginTop: '8px' }}>Hai dải khoảng: giữ nguyên vs có khoản chi · mốc 20/05 · mốc phục hồi</div>
          </div>
          <div className="g g2">
            <div className="card">
              <h3>Khác thói quen ở đâu?</h3>
              <p>Cao hơn mức bạn thường chi (từ 200.000 đến 800.000 ₫ mỗi lần), và rơi vào lúc tiền còn lại đang thấp.</p>
            </div>
            <div className="card">
              <h3>Vì sao mục tiêu bị ảnh hưởng?</h3>
              <p>Trong thời gian này chưa có khoản thu nào bù lại, trong khi các khoản chi định kỳ vẫn đến hạn. Vì vậy bạn cần thêm khoảng từ 7 đến 10 ngày để để dành lại số tiền đã chi.</p>
            </div>
          </div>
          <div className="card f">
            <p>
              <b>Độ chắc chắn: Trung bình</b>
              {' '}· chưa gồm các tài khoản khác
            </p>
          </div>
          <div className="card">
            <h3>Bạn có thể cân nhắc</h3>
            <div className="g g2">
              <div className="opt">
                <div style={{ flex: '1' }}>
                  <h4>Giảm còn 1.000.000 ₫</h4>
                  <p className="sm mut">Chậm khoảng từ 3 đến 5 ngày</p>
                </div>
                <span className="btn s sm2">Thử</span>
              </div>
              <div className="opt">
                <div style={{ flex: '1' }}>
                  <h4>Dời đến sau kỳ thu nhập (khoảng 05/06)</h4>
                  <p className="sm mut">Chậm khoảng từ 4 đến 7 ngày</p>
                </div>
                <span className="btn s sm2">Thử</span>
              </div>
              <div className="opt">
                <div style={{ flex: '1' }}>
                  <h4>Giảm chi tiêu không bắt buộc 400.000 ₫/tháng trong 2 tháng</h4>
                  <p className="sm mut">Có thể rút độ trễ còn từ 2 đến 5 ngày</p>
                </div>
                <span className="btn s sm2">Thử</span>
              </div>
              <div className="opt">
                <div style={{ flex: '1' }}>
                  <h4>Giữ khoản chi, đổi ngày mong muốn</h4>
                  <p className="sm mut">SBF sẽ mở phần sửa mục tiêu kèm ngày gợi ý cho bạn</p>
                </div>
                <span className="btn s sm2">Chọn</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
