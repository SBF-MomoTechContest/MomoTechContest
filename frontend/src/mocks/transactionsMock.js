// Giao dịch mẫu mà SBF "nhận được" sau khi kết nối (mô phỏng). Hình dạng giống dữ liệu BE sẽ trả:
//   GET /v1/demo/users/{user_id}/transactions  ->  { id, amount, direction: 'in'|'out', occurred_at, parse_confidence }
// Mỗi giao dịch KHÔNG kèm tên ngân hàng/ví: giao diện chỉ hiện số tiền và thời gian.
export const SAMPLE_TX = [
  { id: 't1', day: 'Hôm nay · 12/05', time: '14:32', amount: -3000000, impact: true },
  { id: 't2', day: 'Hôm nay · 12/05', time: '08:40', amount: -185000, pending: true },
  { id: 't3', day: 'Hôm qua · 11/05', time: '12:30', amount: -420000 },
  { id: 't4', day: 'Hôm qua · 11/05', time: '19:10', amount: -95000 },
  { id: 't5', day: '10/05', time: '10:02', amount: -1200000, analyzed: true },
  { id: 't6', day: '05/05', time: '09:05', amount: 10000000 },
]

/** Ghép giao dịch mẫu với trạng thái của người dùng (đã xác nhận, tiền mặt tự nhập). */
export function buildTransactions(txState) {
  const confirmed = txState?.confirmed || {}
  const base = SAMPLE_TX.map((t) => {
    const c = confirmed[t.id]
    if (!c) return t
    return { ...t, pending: false, analyzed: true, amount: c.kind === 'in' ? c.amount : -c.amount }
  })
  const extra = (txState?.extra || []).map((e) => ({ id: e.id, day: 'Hôm nay · 12/05', time: e.time, amount: e.kind === 'in' ? e.amount : -e.amount, manual: true }))
  return [...extra, ...base]
}
