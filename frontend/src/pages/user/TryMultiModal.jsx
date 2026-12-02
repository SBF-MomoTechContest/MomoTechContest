// Chuyển từ SBF_User_Desktop_Lowfi.html (mục f5a2) — F5a2 · Pop-up khi bấm khoản thứ 2 hoặc 3.
// Dữ liệu hiện đang để cứng trong giao diện (đúng như wireframe). Khi nối BE, thay bằng dữ liệu từ src/services.
export default function TryMultiModal() {
  return (
    <>
      <div className="fade col">
        <h2>Thử khoản chi/thu</h2>
        <div className="ph" style={{ height: '320px' }}>Form thử khoản chi/thu (mờ)</div>
      </div>
      <div className="ov">
        <div className="modal col" style={{ gap: '14px', width: '480px', textAlign: 'center' }}>
          <span className="chip" style={{ alignSelf: 'center' }}>Sắp ra mắt</span>
          <h3>Thử nhiều khoản cùng lúc</h3>
          <p className="mut">Tính năng này sẽ được phát triển trong tương lai.</p>
          <span className="btn w">Đã hiểu</span>
        </div>
      </div>
    </>
  )
}
