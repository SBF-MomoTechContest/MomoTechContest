// Chuyển từ SBF_Admin_Desktop_Lowfi.html (mục a3) — A3 · Dashboard động.
// Dữ liệu hiện đang để cứng trong giao diện (đúng như wireframe). Khi nối BE, thay bằng dữ liệu từ src/services.
export default function DashboardView() {
  return (
    <>
      <div className="r">
        <div>
          <h2>Thời gian phục hồi sau khoản chi lớn</h2>
          <p className="sm mut">Nhóm có khoản chi lớn · 8.200 người · cập nhật hôm nay 08:00</p>
        </div>
        <div className="rs">
          <span className="btn s">+ Thêm bộ lọc</span>
          <span className="btn s">+ Thêm khối</span>
          <span className="btn">Lưu dashboard</span>
        </div>
      </div>
      <div className="card" style={{ padding: '14px 18px' }}>
        <div className="rs">
          <div className="in" style={{ width: '250px' }}>Chỉ số: Thời gian phục hồi ▾</div>
          <div className="in" style={{ width: '250px' }}>Nhóm: Có khoản chi lớn ▾</div>
          <div className="in" style={{ width: '250px' }}>Thời gian: 90 ngày gần nhất ▾</div>
          <div className="in" style={{ width: '250px' }}>Mốc so sánh: 60 ngày ▾</div>
        </div>
      </div>
      <div className="g g21" style={{ alignItems: 'start' }}>
        <div className="card">
          <div className="r">
            <h3>Số người theo thời gian phục hồi</h3>
            <div className="seg" style={{ width: '220px' }}>
              <span className="on">Cột</span>
              <span>Đường</span>
              <span>Bảng</span>
            </div>
          </div>
          <div className="lg" style={{ margin: '6px 0 8px' }}>
            <span>
              <i style={{ background: 'var(--navy)' }}></i>
              Phục hồi trong 60 ngày
            </span>
            <span>
              <i style={{ background: 'var(--red)' }}></i>
              Mất trên 60 ngày
            </span>
          </div>
          <p className="ax">% số người</p>
          <div className="hist">
            <div className="b">
              <span>22%</span>
              <i style={{ height: '110px' }}></i>
            </div>
            <div className="b">
              <span>38%</span>
              <i style={{ height: '190px' }}></i>
            </div>
            <div className="b m">
              <span>20%</span>
              <i style={{ height: '100px' }}></i>
            </div>
            <div className="b m">
              <span>12%</span>
              <i style={{ height: '60px' }}></i>
            </div>
            <div className="b m">
              <span>8%</span>
              <i style={{ height: '40px' }}></i>
            </div>
          </div>
          <div className="hl">
            <span>Dưới 30 ngày</span>
            <span>30 – 60 ngày</span>
            <span>61 – 75 ngày</span>
            <span>76 – 90 ngày</span>
            <span>Trên 90 ngày</span>
          </div>
          <p className="ax" style={{ textAlign: 'center', marginTop: '4px' }}>Số ngày để phục hồi</p>
        </div>
        <div className="col" style={{ gap: '24px' }}>
          <div className="card col" style={{ gap: '4px' }}>
            <span className="sm mut">
              Thời gian phục hồi thường gặp{' '}
              <span className="info">
                <span className="iq">i</span>
                <span className="tip">Một nửa số người phục hồi nhanh hơn mức này.</span>
              </span>
            </span>
            <div className="num">
              47{' '}
              <small>ngày</small>
            </div>
          </div>
          <div className="card col hero" style={{ gap: '4px' }}>
            <span className="sm mut">Người mất trên 60 ngày để phục hồi</span>
            <div className="num" style={{ color: 'var(--red)' }}>40%</div>
            <p className="sm mut">3.280 trong 8.200 người</p>
          </div>
        </div>
      </div>
      <div className="card">
        <h3>Người mất trên 60 ngày, theo quy mô khoản chi</h3>
        <p className="sm mut">Mỗi thanh cho biết bao nhiêu % người trong từng mức chi đã mất hơn 60 ngày để phục hồi.</p>
        <div className="br">
          <div className="r">
            <span>
              Khoản chi từ 3 đến 5 triệu ₫{' '}
              <span className="mut">(4.200 người)</span>
            </span>
            <b>31%</b>
          </div>
          <div className="bw">
            <div className="bar">
              <i style={{ width: '31%' }}></i>
            </div>
            <span></span>
          </div>
        </div>
        <div className="br">
          <div className="r">
            <span>
              Khoản chi từ 5 đến 10 triệu ₫{' '}
              <span className="mut">(2.900 người)</span>
            </span>
            <b>45%</b>
          </div>
          <div className="bw">
            <div className="bar">
              <i style={{ width: '45%' }}></i>
            </div>
            <span></span>
          </div>
        </div>
        <div className="br">
          <div className="r">
            <span>
              Khoản chi trên 10 triệu ₫{' '}
              <span className="mut">(1.100 người)</span>
            </span>
            <b>60%</b>
          </div>
          <div className="bw">
            <div className="bar m">
              <i style={{ width: '60%' }}></i>
            </div>
            <span></span>
          </div>
        </div>
      </div>
      <div className="ph" style={{ height: '60px' }}>+ Thêm khối</div>
    </>
  )
}
