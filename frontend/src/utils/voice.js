// Cách SBF xưng hô và diễn đạt theo hồ sơ "Về bạn".
// tone khớp tham số của BE: warm = thân mật, neutral = nhẹ nhàng, concise = ngắn gọn.
export const ADDRESSES = [
  { id: 'Mình – bạn', self: 'mình', you: 'bạn' },
  { id: 'Em – anh/chị', self: 'em', you: 'anh/chị' },
  { id: 'Tôi – bạn', self: 'tôi', you: 'bạn' },
]
export const AGES = ['Từ 18 đến 24', 'Từ 25 đến 34', 'Từ 35 đến 44', 'Từ 45 trở lên']
export const STATUSES = ['Sinh viên', 'Đi làm', 'Làm tự do', 'Kinh doanh', 'Khác']
export const TONES = [
  { id: 'warm', label: 'Thân mật, vui vẻ' },
  { id: 'neutral', label: 'Nhẹ nhàng, tinh tế' },
  { id: 'concise', label: 'Ngắn gọn, đi thẳng vào số liệu' },
]

export function voice(profile = {}) {
  const addr = ADDRESSES.find((a) => a.id === profile.address) || ADDRESSES[0]
  const nick = (profile.nickname || '').trim()
  const tone = profile.tone || 'warm'
  return {
    tone,
    you: addr.you,
    self: addr.self,
    nick,
    // Câu mở đầu khi chào: "An ơi," (thân mật) hoặc để trống
    call: tone === 'warm' && nick ? `${nick} ơi,` : '',
    // Câu xem thử trong form "Về bạn"
    preview(goal = 'Học phí', days = 'khoảng từ 10 đến 15 ngày') {
      if (tone === 'concise') return { lead: '', text: `${goal} chậm ${days}. Xem cách điều chỉnh.` }
      if (tone === 'neutral') return { lead: '', text: `${goal} có thể chậm ${days}. ${addr.you[0].toUpperCase() + addr.you.slice(1)} có thể xem vài cách điều chỉnh khi thấy phù hợp.` }
      return { lead: nick ? `${nick} ơi,` : 'Ôi,', text: `${goal} có thể chậm ${days}. Đừng lo, ${addr.self} có vài cách giúp ${addr.you}.` }
    },
  }
}

const pad = (n) => String(n).padStart(2, '0')
/** 2027-06-30 -> 30/06 */
export const fmtDM = (iso) => {
  if (!iso) return ''
  const [, m, d] = iso.split('-')
  return `${d}/${m}`
}
/** 2027-06-30 -> "cuối tháng 6" */
export function monthPart(iso) {
  if (!iso) return ''
  const [, m, d] = iso.split('-').map(Number)
  return `${d <= 10 ? 'đầu' : d <= 20 ? 'giữa' : 'cuối'} tháng ${m}`
}
export const fmtMoney = (n) => `${Math.round(n).toLocaleString('vi-VN')} ₫`
export const todayISO = () => {
  const d = new Date()
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}
export const addDaysISO = (iso, days) => {
  const d = new Date(`${iso}T12:00:00`)
  d.setDate(d.getDate() + days)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}
