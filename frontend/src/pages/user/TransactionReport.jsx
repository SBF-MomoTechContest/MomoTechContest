// Chuyển từ SBF_User_Desktop_Lowfi.html (mục f4) — F4 · Báo cáo khoản chi.
// Dữ liệu hiện đang để cứng trong giao diện (đúng như wireframe). Khi nối BE, thay bằng dữ liệu từ src/services.
export default function TransactionReport() {
  return (
    <>
      <div className="r">
        <h2>Báo cáo khoản chi</h2>
        <span className="btn t">‹ Về Lịch sử</span>
      </div>
      <div className="g g21" style={{ alignItems: 'start' }}>
        <div className="col" style={{ gap: '24px' }}>
          <div className="card col" style={{ gap: '10px' }}>
            <span className="eb">Bạn vừa chi</span>
            <div className="num">3.000.000 ₫</div>
            <p className="sm mut">14:32, ngày 12/05</p>
            <div className="hr" style={{ margin: '6px 0' }}></div>
            <div className="rs">
              <span className="chip k">Khác khá nhiều</span>
              <span>Đây là một trong những khoản chi lớn nhất của bạn trong 3 tháng gần đây.</span>
            </div>
          </div>
          <div className="card col" style={{ gap: '14px' }}>
            <div className="r">
              <h3 style={{ fontSize: '22px', margin: '0' }}>Mục tiêu Học phí bị ảnh hưởng thế nào?</h3>
              <span className="chip">
                Độ chắc chắn: Trung bình{' '}
                <span className="info">
                  <span className="iq">i</span>
                  <span className="tip">Mức tin cậy của ước lượng, tuỳ lượng dữ liệu SBF có về bạn. Chưa gồm các tài khoản khác và tiền mặt.</span>
                </span>
              </span>
            </div>
            <div className="mood down">
              <span className="lead">Ôi không,</span>
              {' '}Học phí có thể chậm khoảng từ 10 đến 15 ngày. Nhưng vẫn có cách điều chỉnh.
            </div>
            <div className="g g2" style={{ gap: '16px' }}>
              <div className="card f col" style={{ gap: '6px' }}>
                <span className="sm mut">
                  Số tiền dành cho mục tiêu mỗi tháng{' '}
                  <span className="info">
                    <span className="iq">i</span>
                    <span className="tip">Ước tính từ thu và chi SBF đã ghi nhận. Không phải số dư tài khoản.</span>
                  </span>
                </span>
                <div className="rs" style={{ flexWrap: 'nowrap' }}>
                  <span className="mut" style={{ fontSize: '20px' }}>1.200.000 ₫</span>
                  <span>→</span>
                  <b className="rd" style={{ fontSize: '22px' }}>850.000 ₫</b>
                </div>
              </div>
              <div className="card f col" style={{ gap: '6px' }}>
                <span className="sm mut">Học phí dự kiến đạt</span>
                <div className="rs" style={{ flexWrap: 'nowrap' }}>
                  <span className="mut" style={{ fontSize: '20px' }} title="Từ 26/06 đến 30/06">cuối tháng 6</span>
                  <span>→</span>
                  <b className="rd" style={{ fontSize: '22px' }} title="Từ 10/07 đến 15/07">giữa tháng 7</b>
                </div>
              </div>
            </div>
          </div>
          <div className="card col" style={{ gap: '6px' }}>
            <h3 style={{ fontSize: '22px', marginBottom: '4px' }}>Điều gì xảy ra tiếp theo?</h3>
            <div className="row" style={{ alignItems: 'flex-start' }}>
              <b className="chip neg">1</b>
              <div className="i">Trong khoảng từ 12 đến 18 ngày tới, số tiền vào có thể chưa bù được số tiền đã chi như những tháng bình thường.</div>
            </div>
            <div className="row" style={{ alignItems: 'flex-start' }}>
              <b className="chip k">2</b>
              <div className="i">
                Dựa trên những khoản chi tương tự, bạn có thể cần khoảng từ 5 đến 7 tuần để thu–chi trở lại nhịp quen thuộc.{' '}
                <span className="info">
                  <span className="iq">i</span>
                  <span className="tip">Thu–chi trở lại nhịp quen thuộc: tiền vào và tiền ra quay về mức bình thường của bạn.</span>
                </span>
              </div>
            </div>
          </div>
          <div className="card col" style={{ gap: '8px' }}>
            <div className="r">
              <b>Xem số liệu SBF đã dùng</b>
              <span>▾</span>
            </div>
            <div className="kv">
              <span>Khoản chi này</span>
              <b>3.000.000 ₫</b>
            </div>
            <div className="kv">
              <span>Bạn thường chi (3 tháng gần đây)</span>
              <b>từ 200.000 đến 800.000 ₫ mỗi lần</b>
            </div>
            <div className="kv">
              <span>Kỳ thu nhập tiếp theo</span>
              <b>khoảng 05/06 (còn 24 ngày)</b>
            </div>
            <div className="kv">
              <span>Chi định kỳ sắp đến hạn</span>
              <b>khoảng 1.800.000 ₫</b>
            </div>
          </div>
        </div>
        <div className="card col">
          <h3>Bạn có thể làm gì</h3>
          <p className="mut">Giảm khoảng 400.000 ₫ chi tiêu không bắt buộc trong 2 tháng tới để sớm trở lại kế hoạch ban đầu.</p>
          <span className="btn w">Điều chỉnh kế hoạch</span>
          <span className="btn t w">Đã hiểu</span>
          <div className="hr" style={{ margin: '6px 0' }}></div>
          <div className="r">
            <span className="sm mut">Cảnh báo này có giúp ích cho bạn không?</span>
            <div className="rs">
              <span className="btn s sm2">Hữu ích</span>
              <span className="btn s sm2">Không cần</span>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
