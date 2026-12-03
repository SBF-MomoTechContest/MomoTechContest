import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import useUserData from '../../hooks/useUserData.js'

// Xác nhận giao dịch khi SBF chưa chắc số tiền hoặc chiều giao dịch. Xác nhận xong, giao dịch hết "Cần xác nhận".
// Khi nối BE: gửi số tiền và chiều đã xác nhận lên API rồi mới phân tích.
export default function TransactionConfirm() {
  const navigate = useNavigate()
  const [tx, setTx] = useUserData('txState')
  const [kind, setKind] = useState('out')
  const [amount, setAmount] = useState('185000')
  const [error, setError] = useState('')

  function confirm(e) {
    e.preventDefault()
    const a = Math.round(Number(amount))
    if (!a || a < 1 || a > 1e9) return setError('Bạn nhập số tiền từ 1 đến 1.000.000.000 ₫ nhé.')
    setTx({ ...tx, confirmed: { ...tx.confirmed, t2: { kind, amount: a } } })
    navigate('/user/lich-su/bao-cao')
  }

  return (
    <>
      <div className="r">
        <div>
          <h2>Xác nhận giao dịch</h2>
          <p className="sm mut">SBF cần bạn kiểm tra khoản này trước khi phân tích.</p>
        </div>
        <button type="button" className="btn t" onClick={() => navigate('/user/lich-su')}>‹ Về Lịch sử</button>
      </div>
      <form className="card col" style={{ maxWidth: 620 }} onSubmit={confirm} noValidate>
        <span className="chip k" style={{ alignSelf: 'flex-start' }}>Cần xác nhận</span>
        <h4>Bạn kiểm tra giúp SBF khoản này nhé</h4>
        <p className="sm mut">SBF chưa chắc về số tiền hoặc chiều giao dịch, nên cần bạn xác nhận trước khi phân tích.</p>
        <p className="sm">Khoản giao dịch ngày 12/05 lúc 08:40</p>
        <div>
          <label className="l" htmlFor="ca">Số tiền (₫)</label>
          <div className="in"><input id="ca" type="number" min="1" value={amount} onChange={(e) => setAmount(e.target.value)} /></div>
        </div>
        <div>
          <label className="l">Chiều giao dịch</label>
          <div className="seg">
            <button type="button" className={kind === 'out' ? 'on' : ''} onClick={() => setKind('out')}>Tiền ra</button>
            <button type="button" className={kind === 'in' ? 'on' : ''} onClick={() => setKind('in')}>Tiền vào</button>
          </div>
        </div>
        {error && <p className="sm" style={{ color: 'var(--red2)' }}><b>{error}</b></p>}
        <button type="submit" className="btn">Xác nhận & phân tích</button>
      </form>
    </>
  )
}
