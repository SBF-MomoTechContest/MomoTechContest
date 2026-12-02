// Chuyển từ SBF_User_Desktop_Lowfi.html (mục f0p) — F0c · Bắt đầu 3/4 — Về bạn (tuỳ chọn).
// Dữ liệu hiện đang để cứng trong giao diện (đúng như wireframe). Khi nối BE, thay bằng dữ liệu từ src/services.
export default function OnboardingProfile() {
  return (
    <>
      <div className="ptop">
        <span className="brand" style={{ fontSize: '30px' }}>SBF.</span>
        <span className="sm mut">Bỏ qua</span>
      </div>
      <div className="main">
        <div className="steps">
          <b>1</b>
          {' '}Giới thiệu{' '}
          <span>—</span>
          {' '}
          <b>2</b>
          {' '}Kết nối{' '}
          <span>—</span>
          {' '}
          <b className="on">3</b>
          {' '}Về bạn{' '}
          <span>—</span>
          {' '}
          <b>4</b>
          {' '}Mục tiêu
        </div>
        <div className="r">
          <div>
            <h2>Cho SBF biết đôi chút về bạn</h2>
            <p className="sm mut">Để SBF nói chuyện theo cách bạn thấy thoải mái. Bạn có thể bỏ qua bước này và chỉnh lại trong Cài đặt.</p>
          </div>
          <span className="chip">Tuỳ chọn</span>
        </div>
        <div className="g g21" style={{ alignItems: 'start' }}>
          <div className="card col" style={{ gap: '18px' }}>
            <div>
              <label className="l">Bạn muốn SBF gọi bạn là gì?</label>
              <div className="in e">An</div>
            </div>
            <div>
              <label className="l">SBF nên xưng hô thế nào?</label>
              <div className="rs">
                <span className="chip k">Mình – bạn</span>
                <span className="chip">Em – anh/chị</span>
                <span className="chip">Tôi – bạn</span>
              </div>
            </div>
            <div>
              <label className="l">Bạn thuộc nhóm tuổi nào?</label>
              <div className="rs">
                <span className="chip">Từ 18 đến 24</span>
                <span className="chip k">Từ 25 đến 34</span>
                <span className="chip">Từ 35 đến 44</span>
                <span className="chip">Từ 45 trở lên</span>
              </div>
            </div>
            <div>
              <label className="l">Hiện tại bạn đang là</label>
              <div className="rs">
                <span className="chip">Sinh viên</span>
                <span className="chip k">Đi làm</span>
                <span className="chip">Làm tự do</span>
                <span className="chip">Kinh doanh</span>
                <span className="chip">Khác</span>
              </div>
            </div>
            <div>
              <label className="l">SBF nên nói chuyện thế nào?</label>
              <div className="g g3" style={{ gap: '12px' }}>
                <div className="opt sel">
                  <div>
                    <h4>Thân mật, vui vẻ</h4>
                  </div>
                </div>
                <div className="opt">
                  <div>
                    <h4>Nhẹ nhàng, tinh tế</h4>
                  </div>
                </div>
                <div className="opt">
                  <div>
                    <h4>Ngắn gọn, đi thẳng vào số liệu</h4>
                  </div>
                </div>
              </div>
            </div>
            <div className="rs">
              <span className="btn">Tiếp tục</span>
              <span className="btn t">Bỏ qua</span>
            </div>
          </div>
          <div className="card f col">
            <span className="eb">Xem thử</span>
            <div className="mood down">
              <span className="lead">An ơi,</span>
              {' '}Học phí có thể chậm khoảng từ 10 đến 15 ngày. Đừng lo, mình có vài cách giúp bạn.
            </div>
            <p className="sm mut">Phong cách này chỉ thay đổi cách SBF diễn đạt. Số liệu của bạn vẫn giữ nguyên.</p>
          </div>
        </div>
      </div>
    </>
  )
}
