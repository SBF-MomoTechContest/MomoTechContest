import { voice } from './voice.js'

const daysText = (r) => (r.low === r.high ? `khoảng ${r.low} ngày` : `khoảng từ ${r.low} đến ${r.high} ngày`)

/**
 * Câu mở đầu cảm xúc theo hướng thay đổi: sớm hơn ("Tuyệt vời!"), chậm hơn ("Ôi không," / "Ôi,"), không đổi ("Yên tâm,").
 * Cảm xúc gắn vào kế hoạch, không phán xét người dùng. Phong cách (tone) lấy từ hồ sơ "Về bạn".
 */
export function moodFor({ direction, range, goalName, profile }) {
  const v = voice(profile)
  const warm = v.tone === 'warm'
  const goal = goalName || 'mục tiêu của bạn'
  if (direction === 'same') {
    return { kind: 'eq', lead: warm ? 'Yên tâm,' : '', text: `khoản này gần như không làm đổi kế hoạch của ${v.you}.` }
  }
  if (direction === 'earlier') {
    return {
      kind: 'up',
      lead: warm ? 'Tuyệt vời!' : '',
      text: v.tone === 'concise' ? `${goal} sớm hơn ${daysText(range)}.` : `${goal} có thể đạt sớm hơn ${daysText(range)}.`,
    }
  }
  const big = range.high >= 7
  const tail = big && v.tone !== 'concise' ? ' Nhưng vẫn có cách điều chỉnh.' : ''
  return {
    kind: 'down',
    lead: warm ? (big ? 'Ôi không,' : 'Ôi,') : '',
    text: v.tone === 'concise' ? `${goal} chậm ${daysText(range)}.` : `${goal} có thể chậm thêm ${daysText(range)}.${tail}`,
  }
}
