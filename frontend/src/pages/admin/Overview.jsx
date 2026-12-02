// Chuyển từ SBF_Admin_Desktop_Lowfi.html (mục a1) — A1 · Tổng quan.
// Dữ liệu hiện đang để cứng trong giao diện (đúng như wireframe). Khi nối BE, thay bằng dữ liệu từ src/services.
export default function Overview() {
  return (
    <>
      <div className="r">
        <h2>Tổng quan</h2>
        <div className="in" style={{ width: '200px' }}>30 ngày gần nhất ▾</div>
      </div>
      <div className="g g4">
        <div className="card col" style={{ gap: '4px' }}>
          <span className="sm mut">
            Người dùng đủ điều kiện{' '}
            <span className="info">
              <span className="iq">i</span>
              <span className="tip">Người dùng có đủ lịch sử giao dịch để SBF phân tích.</span>
            </span>
          </span>
          <div className="num">
            18.400{' '}
            <small>người</small>
          </div>
        </div>
        <div className="card col" style={{ gap: '4px' }}>
          <span className="sm mut">Đã thử khoản chi/thu</span>
          <div className="num">
            11.200{' '}
            <small>người</small>
          </div>
          <p className="sm">
            <b>60,9%</b>
            {' '}trên tổng 18.400 người đủ điều kiện
          </p>
          <p className="sm up">↑ Tăng so với kỳ trước (56,7%)</p>
        </div>
        <div className="card col hero" style={{ gap: '4px' }}>
          <span className="sm mut">
            Gặp độ trễ mục tiêu{' '}
            <span className="info">
              <span className="iq">i</span>
              <span className="tip">Mục tiêu dự kiến đạt muộn hơn từ 7 ngày trở lên sau một khoản chi.</span>
            </span>
          </span>
          <div className="num" style={{ color: 'var(--red)' }}>
            3.150{' '}
            <small>người</small>
          </div>
          <p className="sm">
            <b>25,0%</b>
            {' '}trên tổng 12.600 người có mục tiêu
          </p>
          <p className="sm dn">↑ Tăng so với kỳ trước (23,2%)</p>
        </div>
        <div className="card col" style={{ gap: '4px' }}>
          <span className="sm mut">
            Thời gian phục hồi thường gặp{' '}
            <span className="info">
              <span className="iq">i</span>
              <span className="tip">Một nửa số người phục hồi nhanh hơn mức này. Phục hồi là khi thu–chi trở lại nhịp quen thuộc.</span>
            </span>
          </span>
          <div className="num">
            3{' '}
            <small>tuần</small>
          </div>
          <p className="sm up">↓ Nhanh hơn kỳ trước 2 ngày</p>
        </div>
      </div>
      <div className="g g21">
        <div className="card">
          <div className="r">
            <h3>Xu hướng theo tuần</h3>
            <div className="seg" style={{ width: '200px' }}>
              <span className="on">Tuần</span>
              <span>Ngày</span>
            </div>
          </div>
          <div className="lg" style={{ margin: '6px 0' }}>
            <span>
              <i style={{ background: 'var(--navy)' }}></i>
              Số người thử khoản chi/thu (trục trái)
            </span>
            <span>
              <i style={{ background: 'var(--red)' }}></i>
              % người gặp độ trễ (trục phải)
            </span>
          </div>
          <div className="ph" style={{ height: '240px' }}>Biểu đồ đường, 12 tuần</div>
        </div>
        <div className="card">
          <h3>Nhóm bị ảnh hưởng</h3>
          <p className="sm mut">3.150 người đang gặp độ trễ, được chia theo mức chậm của mục tiêu.</p>
          <div className="br">
            <div className="r">
              <span>Chậm từ 7 đến 18 ngày</span>
              <b>1.640 người</b>
            </div>
            <div className="bw">
              <div className="bar">
                <i style={{ width: '52%' }}></i>
              </div>
              <span>52%</span>
            </div>
          </div>
          <div className="br">
            <div className="r">
              <span>Chậm từ 19 đến 30 ngày</span>
              <b>975 người</b>
            </div>
            <div className="bw">
              <div className="bar">
                <i style={{ width: '31%' }}></i>
              </div>
              <span>31%</span>
            </div>
          </div>
          <div className="br">
            <div className="r">
              <span>Chậm trên 30 ngày</span>
              <b className="dn">535 người</b>
            </div>
            <div className="bw">
              <div className="bar m">
                <i style={{ width: '17%' }}></i>
              </div>
              <span>17%</span>
            </div>
          </div>
          <span className="btn t sm2">Xem chi tiết nhóm ›</span>
        </div>
      </div>
      <div className="g g2">
        <div className="card">
          <h3>Thời gian phục hồi</h3>
          <p className="sm mut">6.400 người đã phục hồi sau khi có khoản chi ảnh hưởng đến kế hoạch.</p>
          <div className="br">
            <div className="r">
              <span>Dưới 2 tuần</span>
              <b>1.792 người</b>
            </div>
            <div className="bw">
              <div className="bar">
                <i style={{ width: '28%' }}></i>
              </div>
              <span>28%</span>
            </div>
          </div>
          <div className="br">
            <div className="r">
              <span>Từ 2 đến 4 tuần</span>
              <b>2.176 người</b>
            </div>
            <div className="bw">
              <div className="bar">
                <i style={{ width: '34%' }}></i>
              </div>
              <span>34%</span>
            </div>
          </div>
          <div className="br">
            <div className="r">
              <span>Từ 4 đến 8 tuần</span>
              <b>1.536 người</b>
            </div>
            <div className="bw">
              <div className="bar">
                <i style={{ width: '24%' }}></i>
              </div>
              <span>24%</span>
            </div>
          </div>
          <div className="br">
            <div className="r">
              <span>Trên 8 tuần</span>
              <b className="dn">896 người</b>
            </div>
            <div className="bw">
              <div className="bar m">
                <i style={{ width: '14%' }}></i>
              </div>
              <span>14%</span>
            </div>
          </div>
        </div>
        <div className="card col">
          <h3>Đặt câu hỏi</h3>
          <div className="in" style={{ minHeight: '70px', alignItems: 'flex-start', color: 'var(--mut)' }}>Ví dụ: Nhóm nào thường mất hơn 2 tháng để phục hồi sau khoản chi lớn?</div>
          <div className="rs">
            <span className="chip">Tỷ lệ gặp độ trễ theo quy mô khoản chi</span>
            <span className="chip">Người có và không có mục tiêu</span>
          </div>
          <span className="btn w">Tạo dashboard từ câu hỏi</span>
        </div>
      </div>
    </>
  )
}
