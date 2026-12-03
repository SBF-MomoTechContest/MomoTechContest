// Chuyển từ SBF_Landing_Login_Lowfi.html (mục L1 — Landing page). Nút "Đăng nhập / Bắt đầu" dẫn tới /dang-nhap,
// "Dành cho quản trị viên" dẫn tới /admin/dang-nhap. Các liên kết #story, #how... là cuộn trong trang.
import { Link } from 'react-router-dom'
import IMG1 from '../../assets/sbf/logo.png'
import IMG2 from '../../assets/sbf/logo.png'
import IMG3 from '../../assets/sbf/logo.png'
import IMG4 from '../../assets/sbf/logo-full.png'
import { IconPresent, IconTryFirst, IconUnderstand } from '../../components/Icons.jsx'

export default function Landing() {
  return (
    <div className="sbf-landing nodsg">
      <div className="frame">
        <div className="nv">
          <div className="bd">
            <img src={IMG1} alt="SBF" />
            <span className="brand">
              SBF
              <i>.</i>
            </span>
          </div>
          <div className="lk">
            <a href="#story">Câu chuyện</a>
            <a href="#value">Tính năng</a>
            <a href="#how">Cách hoạt động</a>
            <a href="#privacy">Quyền riêng tư</a>
          </div>
          <div className="bd">
            <Link className="btn s" to="/dang-nhap">Đăng nhập</Link>
            <Link className="btn" to="/dang-ky">Bắt đầu</Link>
          </div>
        </div>
        <div className="hero">
          <div className="col" style={{ gap: '22px' }}>
            <span className="chip" style={{ alignSelf: 'flex-start' }}>Super Best Friend · Simply Better Finance</span>
            <h1>Chuyện tiền bạc, có bạn cùng lo.</h1>
            <p className="lead">SBF là người bạn thân giúp bạn hiểu mỗi khoản chi ảnh hưởng thế nào đến mục tiêu của mình. Mọi nơi, mọi lúc bạn cần.</p>
            <div className="rs">
              <Link className="btn lg" to="/dang-ky">Bắt đầu cùng SBF</Link>
              <a className="btn s lg" href="#how">Xem cách hoạt động</a>
            </div>
            <div className="trust">
              <span>
                <b>✓</b>
                {' '}Không chuyển tiền thay bạn
              </span>
              <span>
                <b>✓</b>
                {' '}Không đọc mật khẩu, mã OTP
              </span>
              <span>
                <b>✓</b>
                {' '}Ngắt kết nối bất cứ lúc nào
              </span>
            </div>
          </div>
          <div className="hv">
            <img className="cat" src={IMG2} alt="Chú mèo SBF" />
            <div className="mini" style={{ left: '24px', top: '36px' }}>
              <b className="l">Ôi không,</b>
              {' '}khoản chi 3.000.000 ₫ có thể làm mục tiêu Học phí chậm khoảng từ 10 đến 15 ngày. Nhưng vẫn có cách điều chỉnh.
            </div>
            <div className="mini up" style={{ right: '24px', bottom: '56px' }}>
              <b className="l">Tuyệt vời!</b>
              {' '}Khoản thu này có thể giúp Học phí đạt sớm hơn khoảng từ 5 đến 8 ngày.
            </div>
          </div>
        </div>
        <div className="sec navy" id="story">
          <div className="story">
            <div className="art">
              <img src={IMG3} alt="Sibi" />
            </div>
            <div>
              <span className="eb">Câu chuyện của Sibi</span>
              <h2 style={{ marginTop: '8px' }}>Có một người bạn luôn ngồi cạnh bạn</h2>
              <p>Bạn có để ý không? Mèo luôn biết lúc nào bạn cần được ở bên. Nó không nói nhiều và không bao giờ phán xét. Nó chỉ ngồi cạnh, nhìn bạn, và khẽ dụi vào tay khi bạn bối rối.</p>
              <p>SBF được sinh ra từ hình ảnh ấy. Khi một khoản chi làm kế hoạch của bạn thay đổi, chú mèo của SBF sẽ nói cho bạn nghe điều đó nghĩa là gì, rồi cùng bạn tìm cách điều chỉnh. Mọi nơi, mọi lúc bạn cần.</p>
              <p>Và khi bạn không cần, chú mèo lặng lẽ ngồi yên. Quyết định luôn là của bạn. SBF chỉ muốn bạn biết một điều: chuyện tiền bạc, bạn không phải lo một mình.</p>
              <div className="sig">— Sibi, chú mèo của SBF</div>
            </div>
          </div>
        </div>
        <div className="sec" id="value">
          <div style={{ textAlign: 'center' }}>
            <span className="eb">SBF giúp bạn điều gì</span>
            <h2 style={{ marginTop: '8px' }}>Một người bạn thân cho chuyện tiền bạc</h2>
            <p className="sub" style={{ margin: '0 auto' }}>Không bảng biểu rối rắm. SBF nói với bạn bằng lời dễ hiểu, đúng lúc bạn cần.</p>
          </div>
          <div className="g g3" style={{ marginTop: '40px' }}>
            <div className="card val col">
              <div className="ic2 icwrap"><IconUnderstand /></div>
              <h3>Hiểu từng khoản chi</h3>
              <p className="mut">SBF đọc thông báo giao dịch mà bạn cho phép, rồi cho bạn biết khoản nào khác thường và vì sao.</p>
            </div>
            <div className="card val col">
              <div className="ic2 icwrap"><IconTryFirst /></div>
              <h3>Thử trước khi quyết định</h3>
              <p className="mut">Nhập một khoản chi hoặc thu dự kiến, SBF cho bạn thấy kế hoạch thay đổi thế nào trước khi bạn chi thật.</p>
            </div>
            <div className="card val col">
              <div className="ic2 icwrap"><IconPresent /></div>
              <h3>Có mặt khi bạn cần</h3>
              <p className="mut">SBF chỉ nhắc khi thật sự đáng chú ý, kèm vài gợi ý nhẹ nhàng để bạn điều chỉnh. Còn lại, SBF lặng lẽ ở bên.</p>
            </div>
          </div>
        </div>
        <div className="sec tinted" id="how">
          <div style={{ textAlign: 'center' }}>
            <span className="eb">Cách hoạt động</span>
            <h2 style={{ marginTop: '8px' }}>Bắt đầu chỉ với 3 bước</h2>
          </div>
          <div className="stps">
            <div className="st">
              <div className="n">1</div>
              <h4>Kết nối</h4>
              <p className="mut" style={{ marginTop: '6px' }}>Bạn cho phép SBF đọc thông báo giao dịch từ những ứng dụng bạn chọn.</p>
            </div>
            <div className="st">
              <div className="n">2</div>
              <h4>Hiểu</h4>
              <p className="mut" style={{ marginTop: '6px' }}>SBF cho bạn biết mỗi khoản chi ảnh hưởng thế nào đến mục tiêu của bạn.</p>
            </div>
            <div className="st">
              <div className="n">3</div>
              <h4>Điều chỉnh</h4>
              <p className="mut" style={{ marginTop: '6px' }}>Bạn chọn cách điều chỉnh hợp với mình. Quyết định luôn là của bạn.</p>
            </div>
          </div>
          <div style={{ textAlign: 'center', marginTop: '40px' }}>
            <Link className="btn lg" to="/dang-ky">Bắt đầu cùng SBF</Link>
          </div>
        </div>
        <div className="sec" id="privacy">
          <div className="pv">
            <div className="col" style={{ gap: '16px' }}>
              <span className="eb">Quyền riêng tư</span>
              <h2>Tiền của bạn, quyền của bạn</h2>
              <p className="sub">SBF chỉ đọc những gì cần thiết để giúp bạn. Bạn luôn nắm quyền: ngắt kết nối hay xoá dữ liệu bất cứ lúc nào trong Cài đặt.</p>
              <div className="rs">
                <span className="chip">Ngắt kết nối bất cứ lúc nào</span>
                <span className="chip">Xoá dữ liệu khi bạn muốn</span>
              </div>
            </div>
            <div className="card">
              <h4>SBF chỉ đọc</h4>
              <div className="li y">
                <b>✓</b>
                <span>Số tiền của mỗi giao dịch</span>
              </div>
              <div className="li y">
                <b>✓</b>
                <span>Khoản đó là thu hay chi</span>
              </div>
              <div className="li y">
                <b>✓</b>
                <span>Thời điểm giao dịch</span>
              </div>
              <div style={{ height: '1px', background: 'var(--deco)', margin: '16px 0' }}></div>
              <h4>SBF không bao giờ đọc</h4>
              <div className="li n">
                <b>✕</b>
                <span>Mật khẩu của bạn</span>
              </div>
              <div className="li n">
                <b>✕</b>
                <span>Mã OTP ngân hàng</span>
              </div>
              <div className="li n">
                <b>✕</b>
                <span>Tin nhắn cá nhân</span>
              </div>
            </div>
          </div>
        </div>
        <div className="sec tinted">
          <span className="eb">Câu hỏi thường gặp</span>
          <h2 style={{ marginTop: '8px' }}>Bạn có thể đang thắc mắc</h2>
          <div className="faq">
            <div>
              <h4>
                SBF có chuyển tiền thay tôi không?{' '}
                <span>＋</span>
              </h4>
              <p>Không. SBF chỉ giúp bạn hiểu và gợi ý. SBF không chuyển tiền, không đổi hạn mức và không quyết định thay bạn.</p>
            </div>
            <div>
              <h4>
                Dữ liệu của tôi được dùng như thế nào?{' '}
                <span>＋</span>
              </h4>
              <p>SBF dùng dữ liệu để tính tác động của từng khoản chi lên mục tiêu của chính bạn. Dữ liệu thống kê chỉ được tổng hợp ẩn danh.</p>
            </div>
            <div>
              <h4>
                Tôi dùng iPhone hay Android đều được chứ?{' '}
                <span>＋</span>
              </h4>
              <p>Được. Với Android, bạn cấp quyền đọc thông báo. Với iPhone, bạn cài một lối tắt (Shortcut) rất nhanh.</p>
            </div>
          </div>
        </div>
        <div className="band">
          <div>
            <h2>Sẵn sàng có bạn cùng lo chuyện tiền bạc?</h2>
            <p>Bắt đầu cùng SBF và để chú mèo ngồi cạnh bạn.</p>
          </div>
          <Link className="btn cream lg" to="/dang-ky">Bắt đầu cùng SBF</Link>
        </div>
        <div className="ft">
          <div className="cols">
            <div className="col" style={{ gap: '10px' }}>
              <img src={IMG4} alt="Super Best Friend" style={{ height: '150px', alignSelf: 'flex-start' }} />
              <p className="sm mut" style={{ maxWidth: '300px' }}>Chuyện tiền bạc, có bạn cùng lo.</p>
            </div>
            <div>
              <h4>Về SBF</h4>
              <a href="#story">Câu chuyện của Sibi</a>
              <a href="#how">Cách hoạt động</a>
              <a href="#privacy">Quyền riêng tư</a>
            </div>
            <div>
              <h4>Hỗ trợ</h4>
              <a href="#">Câu hỏi thường gặp</a>
              <a href="#">Liên hệ với SBF</a>
            </div>
            <div>
              <h4>Pháp lý</h4>
              <a href="#">Điều khoản sử dụng</a>
              <a href="#">Chính sách quyền riêng tư</a>
            </div>
          </div>
          <div className="bt">
            <span>© 2026 SBF · Super Best Friend. Simply Better Finance. SBF cung cấp thông tin tham khảo, không phải tư vấn tài chính.</span>
            <Link style={{ color: 'var(--navy)', textDecoration: 'underline' }} to="/admin/dang-nhap">Dành cho quản trị viên →</Link>
          </div>
        </div>
      </div>
    </div>
  )
}
