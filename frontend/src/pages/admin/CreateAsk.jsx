import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import Steps from '../../components/Steps.jsx'
import useUserData from '../../hooks/useUserData.js'
import { ADMIN_STEPS, CATALOG } from '../../mocks/dashboardMock.js'
import { draftDashboard } from '../../services/dashboardService.js'

// Tạo dashboard — bước 1: đặt câu hỏi. SBF hiểu câu hỏi (draftDashboard) rồi sang bước xác nhận;
// nếu chưa hiểu / bị chặn / nhóm quá nhỏ / quá lớn / chưa có chỉ số thì báo ngay tại đây (các tình huống của A2c).
const SUGGESTIONS = [
  'Nhóm nào thường mất hơn 2 tháng để phục hồi sau khoản chi lớn?',
  'Mức bất thường của người có mục tiêu trong 30 ngày',
  'Thời gian phục hồi của người chưa có mục tiêu',
  'Tỷ lệ mở báo cáo trong 30 ngày',
]

export default function CreateAsk() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [, setDraft] = useUserData('draft')
  const [prompt, setPrompt] = useState(params.get('q') || '')
  const [busy, setBusy] = useState(false)
  const [res, setRes] = useState(null)
  const [failed, setFailed] = useState(false)

  async function ask(text = prompt) {
    setBusy(true)
    setRes(null)
    setFailed(false)
    try {
      const out = await draftDashboard(text)
      if (out.status === 'draft') {
        setDraft({ ...out, question: text.trim() })
        navigate('/admin/tao-dashboard/xac-nhan')
        return
      }
      setRes(out)
    } catch {
      setFailed(true)
    } finally {
      setBusy(false)
    }
  }
  const pick = (text) => {
    setPrompt(text)
    setRes(null)
  }
  const retryWith = (text) => {
    setPrompt(text)
    ask(text)
  }

  return (
    <>
      <div>
        <h2>Tạo dashboard</h2>
        <p className="sm mut">Hỏi bằng lời thường, SBF sẽ dựng dashboard giúp bạn.</p>
      </div>
      <Steps current={1} labels={ADMIN_STEPS} />
      <form className="card col" style={{ gap: '16px', maxWidth: '980px' }} onSubmit={(e) => { e.preventDefault(); ask() }}>
        <div className="in e" style={{ minHeight: '130px', alignItems: 'flex-start' }}>
          <textarea
            aria-label="Câu hỏi của bạn"
            placeholder="Ví dụ: Nhóm nào thường mất hơn 2 tháng để phục hồi sau khoản chi lớn?"
            value={prompt}
            maxLength={500}
            onChange={(e) => setPrompt(e.target.value)}
            style={{ minHeight: 100, resize: 'vertical' }}
          />
        </div>
        <div className="r">
          <div className="rs">
            <span className="sm mut">Thử hỏi:</span>
            {SUGGESTIONS.map((s) => (
              <button key={s} type="button" className="chip" onClick={() => pick(s)}>{s}</button>
            ))}
          </div>
          <button type="submit" className="btn" disabled={busy || !prompt.trim()}>{busy ? 'Đang xử lý…' : 'Tiếp tục ›'}</button>
        </div>
      </form>

      {failed && (
        <div className="card col" style={{ maxWidth: '980px' }}>
          <h4>SBF chưa xử lý được câu hỏi này</h4>
          <p className="sm mut">Câu hỏi của bạn vẫn còn nguyên. Bạn thử lại sau ít phút nhé.</p>
        </div>
      )}
      {res && (
        <div className="card col" style={{ maxWidth: '980px' }} role="status">
          {res.status === 'needs_clarification' && (
            <>
              <h4>Bạn muốn đo “mức ảnh hưởng” bằng chỉ số nào?</h4>
              <p className="sm mut">Bạn chọn một chỉ số, SBF sẽ dựng dashboard ngay.</p>
              <div className="rs">
                {res.options.map((o) => (
                  <button key={o} type="button" className="chip" onClick={() => retryWith(`${prompt.trim()} (${CATALOG[o].label})`)}>{CATALOG[o].title}</button>
                ))}
              </div>
            </>
          )}
          {res.status === 'too_small' && (
            <>
              <h4>Nhóm này chưa đủ lớn để hiển thị</h4>
              <p className="sm mut">Nhóm chỉ có {res.count} người, thấp hơn mức tối thiểu 50 người. SBF làm vậy để bảo vệ quyền riêng tư của người dùng.</p>
              <div className="rs">
                <button type="button" className="btn s sm2" onClick={() => retryWith('Thời gian phục hồi của mọi người trong 90 ngày')}>Gộp nhóm lân cận</button>
                <button type="button" className="btn t sm2" onClick={() => retryWith('Thời gian phục hồi của mọi người trong 180 ngày')}>Mở rộng thời gian</button>
              </div>
            </>
          )}
          {res.status === 'forbidden' && (
            <>
              <h4>{res.reason_code === 'invalid_prompt' ? 'Câu hỏi hơi ngắn để SBF hiểu' : 'SBF chỉ có thể xem số liệu tổng hợp'}</h4>
              <p className="sm mut">
                {res.reason_code === 'invalid_prompt'
                  ? 'Bạn mô tả thêm một chút (chỉ số, nhóm người dùng, khoảng thời gian) để SBF hiểu đúng nhé.'
                  : 'Dashboard không thể sửa, xoá hay tác động lên tài khoản của người dùng. Bạn thử đặt lại câu hỏi nhé.'}
              </p>
              <button type="button" className="btn s sm2" style={{ alignSelf: 'flex-start' }} onClick={() => { setPrompt(''); setRes(null) }}>Đặt lại câu hỏi</button>
            </>
          )}
          {res.status === 'unavailable' && (
            <>
              <h4>SBF chưa có chỉ số về {res.topic}</h4>
              <p className="sm mut">SBF không ghi nhận người dùng chi tiền cho mục đích gì. Bạn có thể thử các chỉ số gần nhất:</p>
              <div className="rs">{res.nearest.map((n) => <span key={n} className="chip">{n}</span>)}</div>
            </>
          )}
          {res.status === 'too_large' && (
            <>
              <h4>Câu hỏi này hơi lớn so với giới hạn truy vấn</h4>
              <p className="sm mut">Bạn thử thu hẹp khoảng thời gian hoặc nhóm người dùng để SBF trả kết quả nhanh hơn nhé.</p>
              <button type="button" className="btn s sm2" style={{ alignSelf: 'flex-start' }} onClick={() => retryWith('Thời gian phục hồi của mọi người trong 90 ngày')}>Thu hẹp thời gian</button>
            </>
          )}
        </div>
      )}
    </>
  )
}
