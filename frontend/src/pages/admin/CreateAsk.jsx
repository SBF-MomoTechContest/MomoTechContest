// Chuyển từ SBF_Admin_Desktop_Lowfi.html (mục a2a) — A2a · Tạo dashboard — đặt câu hỏi.
// Dữ liệu hiện đang để cứng trong giao diện (đúng như wireframe). Khi nối BE, thay bằng dữ liệu từ src/services.
export default function CreateAsk() {
  return (
    <>
      <div>
        <h2>Tạo dashboard</h2>
        <p className="sm mut">Hỏi bằng lời thường, SBF sẽ dựng dashboard giúp bạn.</p>
      </div>
      <div className="steps">
        <b className="on">1</b>
        {' '}Câu hỏi{' '}
        <span>—</span>
        {' '}
        <b>2</b>
        {' '}Xác nhận{' '}
        <span>—</span>
        {' '}
        <b>3</b>
        {' '}Dashboard
      </div>
      <div className="card col" style={{ gap: '16px', maxWidth: '980px' }}>
        <div className="in e" style={{ minHeight: '130px', alignItems: 'flex-start', color: 'var(--mut)' }}>Ví dụ: Nhóm nào thường mất hơn 2 tháng để phục hồi sau khoản chi lớn?</div>
        <div className="r">
          <div className="rs">
            <span className="sm mut">Thử hỏi:</span>
            <span className="chip">Tỷ lệ gặp độ trễ theo quy mô khoản chi</span>
            <span className="chip">Số người thử khoản chi theo tuần</span>
            <span className="chip">Người có và không có mục tiêu</span>
          </div>
          <span className="btn">Tiếp tục ›</span>
        </div>
      </div>
    </>
  )
}
