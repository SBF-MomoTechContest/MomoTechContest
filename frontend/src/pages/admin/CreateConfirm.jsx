// Chuyển từ SBF_Admin_Desktop_Lowfi.html (mục a2b) — A2b · Tạo dashboard — xác nhận câu hỏi.
// Dữ liệu hiện đang để cứng trong giao diện (đúng như wireframe). Khi nối BE, thay bằng dữ liệu từ src/services.
export default function CreateConfirm() {
  return (
    <>
      <div>
        <h2>Xác nhận câu hỏi</h2>
        <p className="sm mut">Bấm vào phần gạch chân nếu bạn muốn chỉnh lại.</p>
      </div>
      <div className="steps">
        <b>1</b>
        {' '}Câu hỏi{' '}
        <span>—</span>
        {' '}
        <b className="on">2</b>
        {' '}Xác nhận{' '}
        <span>—</span>
        {' '}
        <b>3</b>
        {' '}Dashboard
      </div>
      <div className="card col" style={{ gap: '14px', maxWidth: '1000px' }}>
        <span className="eb">Bạn hỏi</span>
        <p className="mut">"Nhóm người dùng nào thường mất hơn 2 tháng để phục hồi sau khoản chi lớn?"</p>
        <div className="hr" style={{ height: '1px', background: 'var(--deco)' }}></div>
        <p style={{ fontSize: '20px', lineHeight: '1.8' }}>
          Xem{' '}
          <span className="tok">phân bố thời gian phục hồi</span>
          {' '}của nhóm{' '}
          <span className="tok">có khoản chi lớn</span>
          , trong{' '}
          <span className="tok">90 ngày gần nhất</span>
          , và tỷ lệ người mất{' '}
          <span className="tok">trên 60 ngày</span>
          .
        </p>
        <p className="sm mut">Trong câu hỏi này, “khoản chi lớn” là khoản từ 3.000.000 ₫ trở lên, và “phục hồi” nghĩa là thu–chi đã trở lại nhịp quen thuộc.</p>
      </div>
      <div className="rs" style={{ maxWidth: '1000px' }}>
        <span className="stat">
          <b>✓</b>
          {' '}Chỉ đọc dữ liệu, không thay đổi gì
        </span>
        <span className="stat">
          <b>✓</b>
          {' '}Nhóm 8.200 người, đủ lớn để hiển thị
        </span>
        <span className="stat">
          <b>✓</b>
          {' '}Nằm trong giới hạn truy vấn
        </span>
        <span className="btn t sm2">Chi tiết ▾</span>
      </div>
      <div className="col" style={{ maxWidth: '1000px' }}>
        <span className="sm mut">Xem câu lệnh SQL (chỉ đọc) ▾</span>
        <div className="code">{`SELECT recovery_bucket, COUNT(*) AS n_users
FROM recovery_summary
WHERE spend_band = 'large' AND period = 'last_90d'
GROUP BY recovery_bucket;`}</div>
      </div>
      <div className="rs">
        <span className="btn">Dựng dashboard ›</span>
        <span className="btn t">‹ Sửa câu hỏi</span>
      </div>
    </>
  )
}
