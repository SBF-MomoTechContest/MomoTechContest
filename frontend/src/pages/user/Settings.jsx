// Chuyển từ SBF_User_Desktop_Lowfi.html (mục f6) — F6 · Cài đặt.
// Dữ liệu hiện đang để cứng trong giao diện (đúng như wireframe). Khi nối BE, thay bằng dữ liệu từ src/services.
export default function Settings() {
  return (
    <>
      <h2>Cài đặt</h2>
      <div className="card">
        <div className="r">
          <h3>Ứng dụng đã kết nối</h3>
          <span className="btn s">+ Thêm ứng dụng</span>
        </div>
        <div className="row">
          <span className="ic"></span>
          <div className="i">
            <b>Ứng dụng thanh toán 1</b>
            <small>Android · quyền đọc thông báo</small>
          </div>
          <div style={{ width: '220px' }}>
            <span className="chip">Đang hoạt động</span>
            <small className="mut sm" style={{ display: 'block' }}>Nhận gần nhất: 12/05 14:32</small>
          </div>
          <span className="btn s sm2">Ngắt kết nối</span>
        </div>
        <div className="row">
          <span className="ic"></span>
          <div className="i">
            <b>Ứng dụng thanh toán 2</b>
            <small>Android · quyền đọc thông báo</small>
          </div>
          <div style={{ width: '220px' }}>
            <span className="chip k">Không nhận được dữ liệu</span>
            <small className="mut sm" style={{ display: 'block' }}>Nhận gần nhất: 05/05 18:10</small>
          </div>
          <span className="btn s sm2">Kiểm tra</span>
        </div>
        <div className="ctx dsg" style={{ marginTop: '8px' }}>Trong sản phẩm, tên ứng dụng thật hiển thị ở đây để người dùng quản lý quyền theo từng ứng dụng. Wireframe để tên chung.</div>
      </div>
      <div className="card">
        <h3>Quản lý quyền</h3>
        <div className="row">
          <div className="i">
            Quyền đọc thông báo
            <small>Đã được cấp trên điện thoại của bạn</small>
          </div>
          <span className="btn s sm2">Mở hướng dẫn</span>
        </div>
        <div className="row">
          <div className="i">
            Ứng dụng được phép đọc
            <small>2 ứng dụng</small>
          </div>
          <span className="btn s sm2">Chỉnh sửa</span>
        </div>
        <div className="row">
          <div className="i">
            Phạm vi đọc
            <small>SBF chỉ đọc số tiền, chiều tiền và thời điểm giao dịch. SBF không đọc mã OTP hay mật khẩu của bạn.</small>
          </div>
        </div>
      </div>
      <div className="card">
        <h3>Thông báo</h3>
        <div className="row">
          <div className="i">
            SBF sẽ báo cho bạn khi một khoản chi ảnh hưởng đáng kể đến kế hoạch
            <small>SBF chỉ nhắc khi tác động đủ lớn và kết quả đủ chắc chắn, để không làm phiền bạn.</small>
          </div>
          <span className="tg"></span>
        </div>
        <div className="row">
          <div className="i">Nhắc bạn xác nhận những giao dịch SBF chưa chắc</div>
          <span className="tg"></span>
        </div>
        <div className="row">
          <div className="i">Gửi cho bạn bản tóm tắt mỗi tuần</div>
          <span className="tg off"></span>
        </div>
      </div>
      <div className="card">
        <div className="r">
          <h3>Cách SBF nói chuyện với bạn</h3>
          <span className="btn s sm2">Chỉnh sửa</span>
        </div>
        <div className="row">
          <div className="i">
            Cách gọi
            <small>An · xưng hô "Mình – bạn"</small>
          </div>
        </div>
        <div className="row">
          <div className="i">
            Độ tuổi
            <small>Từ 25 đến 34</small>
          </div>
        </div>
        <div className="row">
          <div className="i">
            Hiện tại
            <small>Đi làm</small>
          </div>
        </div>
        <div className="row">
          <div className="i">
            Phong cách
            <small>Thân mật, vui vẻ</small>
          </div>
        </div>
        <div className="row">
          <div className="i">
            Xoá thông tin này
            <small>SBF sẽ quay về cách nói chuyện mặc định. Số liệu của bạn vẫn giữ nguyên.</small>
          </div>
          <span className="btn d sm2">Xoá</span>
        </div>
      </div>
      <div className="card">
        <h3>Dữ liệu cá nhân</h3>
        <div className="row">
          <div className="i">
            Xem dữ liệu SBF đang giữ
            <small>Gồm các giao dịch đã được chuẩn hoá và mục tiêu của bạn. Nội dung thông báo gốc chỉ được giữ tạm thời để xử lý.</small>
          </div>
          <span className="btn s sm2">Xem</span>
        </div>
        <div className="row">
          <div className="i">Xuất dữ liệu</div>
          <span className="btn s sm2">Xuất</span>
        </div>
        <div className="row">
          <div className="i">
            Xoá toàn bộ dữ liệu của tôi
            <small>Sau khi xoá, bạn sẽ không thể khôi phục lại dữ liệu.</small>
          </div>
          <span className="btn d sm2">Xoá dữ liệu</span>
        </div>
      </div>
    </>
  )
}
