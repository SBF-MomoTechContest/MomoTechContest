import { addDaysISO, todayISO } from '../utils/voice.js'

// MÔ PHỎNG "Thử khoản chi/thu" — KHÔNG phải model. Công thức đơn giản theo số tiền, chỉ để giao diện có phản ứng.
// Hình dạng kết quả bám theo khung báo cáo của BE (backend/finpath/report_view.py: frame_version, kind, sections[].facts,
// coverage), cộng thêm vài trường mô phỏng ghi chú "MỞ RỘNG" mà BE hiện chưa trả (số ngày chậm, mốc ngày).

export const USUAL_RANGE = [200000, 800000] // mức chi thường gặp trong 90 ngày
export const CAPACITY_BEFORE = 1200000 // số tiền dành cho mục tiêu mỗi tháng trước khoản chi
export const BASELINE_SHIFT_DAYS = 12 // dự kiến hiện tại đã trễ 12 ngày vì khoản chi mẫu 3.000.000 ₫
export const NEXT_INCOME_IN_DAYS = 24 // kỳ thu nhập tiếp theo (mô phỏng)

const m = (amount) => amount / 1e6

export function delayRange(amount) {
  return { low: Math.round(m(amount) * 3.4), high: Math.round(m(amount) * 5.0) }
}
const scale = (r, lo, hi) => ({ low: Math.round(r.low * lo), high: Math.round(r.high * hi) })

export function anomalyLevel(amount) {
  return amount <= 500000 ? 'low' : amount <= 1500000 ? 'medium' : 'high'
}

/** Kết quả đánh giá một khoản chi/thu giả định. input: { kind: 'out'|'in', amount, date, goal? } */
export function mockEvaluate({ kind, amount, date, goal }) {
  const out = kind === 'out'
  const delay = delayRange(amount)
  const same = delay.high <= 1
  const capDelta = Math.round((amount * 0.1167) / 10000) * 10000
  const affected = { low: Math.round(m(amount) * 4), high: Math.round(m(amount) * 6) }
  const recovery = { low: Math.max(1, Math.round(m(amount) * 1.67)), high: Math.max(1, Math.round(m(amount) * 2.33)) }
  const bufferBefore = { low: 3600000, high: 4400000 }
  const bufferAfter = out
    ? { low: Math.max(0, bufferBefore.low - amount), high: Math.max(0, bufferBefore.high - amount) }
    : { low: bufferBefore.low + amount, high: bufferBefore.high + amount }

  const baseDate = goal ? addDaysISO(goal.date, BASELINE_SHIFT_DAYS) : null
  const scenarioMid = baseDate ? addDaysISO(baseDate, (out ? 1 : -1) * Math.round((delay.low + delay.high) / 2)) : null

  return {
    frame_version: '1.0',
    kind: 'hypothetical',
    label: 'Kịch bản dự tính',
    status: 'ready',
    input: { kind, amount, date },
    direction: same ? 'same' : out ? 'later' : 'earlier',
    sections: [
      { id: 'unusual', facts: { anomaly_level: anomalyLevel(amount), usual_range: USUAL_RANGE } },
      { id: 'impact', facts: { affected_days_range: out ? affected : null, buffer_before: bufferBefore, buffer_after: bufferAfter } },
      { id: 'recovery', facts: { recovery_weeks_range: out ? recovery : null } },
      goal
        ? {
            id: 'goal',
            facts: {
              name: goal.name,
              monthly_capacity_before: CAPACITY_BEFORE,
              monthly_capacity_after: out ? Math.max(0, CAPACITY_BEFORE - capDelta) : CAPACITY_BEFORE + capDelta,
              // MỞ RỘNG (BE chưa trả trong khung báo cáo):
              delay_days_range: delay,
              date_before: baseDate,
              date_after: scenarioMid,
            },
          }
        : null,
      { id: 'action', facts: { action_code: 'REVIEW_FLEXIBLE_SPENDING' } },
    ].filter(Boolean),
    coverage: { level: 'medium', note: 'Ước tính từ giao dịch quan sát được; có thể thiếu tài khoản hoặc tiền mặt.' },
  }
}

const roundTo = (n, step) => Math.max(step, Math.round(n / step) * step)

/** Các phương án gợi ý cho một khoản chi (kèm độ trễ ước tính). */
export function mockOptions({ amount }) {
  const delay = delayRange(amount)
  const half = roundTo(amount / 2, 100000)
  const today = todayISO()
  return [
    { id: 'half', title: `Giảm còn ${half.toLocaleString('vi-VN')} ₫`, delay: delayRange(half), apply: { amount: half } },
    {
      id: 'defer',
      title: 'Dời đến sau kỳ thu nhập',
      delay: scale(delay, 0.6, 0.7),
      apply: { date: addDaysISO(today, NEXT_INCOME_IN_DAYS + 1) },
      dateHint: addDaysISO(today, NEXT_INCOME_IN_DAYS),
    },
    { id: 'cut', title: 'Giảm chi tiêu không bắt buộc 400.000 ₫/tháng trong 2 tháng', delay: scale(delay, 0.3, 0.5), apply: null, trimmed: true },
    { id: 'goaldate', title: 'Giữ khoản chi, đổi ngày mong muốn', delay: null, apply: null, editGoal: true },
  ]
}
