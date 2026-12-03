// MÔ PHỎNG "Dashboard động" cho admin. Bám hợp đồng của BE (backend/finpath/dashboard.py, api.py):
//   POST /v1/demo/admin/dashboard/drafts   { prompt }               -> { status: 'draft'|'needs_clarification'|'forbidden', ...kế hoạch }
//   POST /v1/demo/admin/dashboard/confirm  { draft_id, plan }       -> { definition, snapshot }
//   GET  /v1/demo/admin/dashboard/{id}                              -> snapshot (số liệu tổng hợp, nhóm tối thiểu 50 người)
// BE chỉ cho phép: metric ∈ CATALOG, cohort ∈ {all, large_spend, has_goal, no_goal}, period 1..365 ngày, comparison = null.
// Chỉ recovery_days và anomaly_level có số liệu; hai chỉ số còn lại trả 422 ("unsupported metric") khi xác nhận.
// Đặt tên, chia sẻ, đổi tên, tạo bản sao CHƯA có trong BE: hiện chỉ lưu ở trình duyệt.

export const MIN_COHORT = 50
export const ADMIN_STEPS = ['Câu hỏi', 'Xác nhận', 'Dashboard']

export const CATALOG = {
  recovery_days: { label: 'thời gian phục hồi', title: 'Thời gian phục hồi', unit: 'ngày', blocks: ['distribution', 'kpi', 'cohort_bar'], available: true },
  anomaly_level: { label: 'mức bất thường', title: 'Mức bất thường', unit: '%', blocks: ['distribution', 'cohort_bar'], available: true },
  report_open_rate: { label: 'tỷ lệ mở báo cáo', title: 'Tỷ lệ mở báo cáo', unit: '%', blocks: ['kpi', 'time_series'], available: false },
  plan_adjustment_rate: { label: 'tỷ lệ điều chỉnh kế hoạch', title: 'Tỷ lệ điều chỉnh kế hoạch', unit: '%', blocks: ['kpi', 'time_series'], available: false },
}
export const COHORTS = {
  all: 'tất cả người dùng',
  large_spend: 'có khoản chi lớn',
  has_goal: 'có mục tiêu',
  no_goal: 'chưa có mục tiêu',
}
export const COHORT_CHIP = { all: 'Mọi nhóm', large_spend: 'Khoản chi lớn', has_goal: 'Có mục tiêu', no_goal: 'Chưa có mục tiêu' }
export const PERIODS = [7, 30, 60, 90, 180]
export const BLOCK_LABEL = { distribution: 'Phân bố', kpi: 'Chỉ số chính', cohort_bar: 'So sánh theo quy mô khoản chi', time_series: 'Xu hướng theo tuần' }

// ---------- Hiểu câu hỏi (mô phỏng RulePlanner + preflight của BE) ----------
const METRIC_WORDS = {
  recovery_days: ['phục hồi', 'recovery'],
  report_open_rate: ['mở báo cáo', 'open rate'],
  plan_adjustment_rate: ['điều chỉnh kế hoạch', 'adjustment'],
  anomaly_level: ['bất thường', 'anomaly'],
}

export function interpretPrompt(prompt) {
  const text = String(prompt || '').trim()
  const p = text.toLowerCase()
  if (text.length < 5) return { status: 'forbidden', reason_code: 'invalid_prompt' }
  if (/(<\|.*?\|>|```|https?:\/\/|ignore\s+(previous|all)\s+instructions|bỏ qua (mọi |các )?chỉ dẫn|\b(drop|alter|insert|update)\s+(table|into))/i.test(text)) return { status: 'forbidden', reason_code: 'untrusted_instruction' }
  if (/(xoá|xóa|delete|chặn|block account)/i.test(p)) return { status: 'forbidden', reason_code: 'forbidden_action' }
  if (/du học|thu nhập trên 50/.test(p)) return { status: 'too_small', count: 32 }
  if (/(\d+)\s*năm/.test(p) || /(từng ngày|theo từng ngày|toàn bộ giao dịch)/.test(p)) return { status: 'too_large' }
  if (/mục đích/.test(p)) return { status: 'unavailable', topic: 'mục đích chi tiêu', nearest: ['Quy mô khoản chi', 'Thời điểm chi'] }
  const metric = Object.keys(METRIC_WORDS).find((k) => METRIC_WORDS[k].some((w) => p.includes(w)))
  if (!metric) return { status: 'needs_clarification', missing: 'metric', options: ['recovery_days', 'anomaly_level', 'report_open_rate'] }
  const cohort = /không có mục tiêu|chưa có mục tiêu/.test(p) ? 'no_goal' : /có mục tiêu/.test(p) ? 'has_goal' : /chi lớn|khoản lớn/.test(p) ? 'large_spend' : 'all'
  const per = p.match(/(?:trong(?: vòng)?\s*)(\d+)\s*(ngày|tuần|tháng)/) || p.match(/(\d+)\s*(ngày|tuần|tháng)\s*gần nhất/)
  const days = per ? Number(per[1]) * (per[2] === 'tuần' ? 7 : per[2] === 'tháng' ? 30 : 1) : 90
  if (days > 365) return { status: 'too_large' }
  const thr = p.match(/(?:hơn|trên)\s*(\d+)\s*(ngày|tháng)/)
  const threshold = thr ? Number(thr[1]) * (thr[2] === 'tháng' ? 30 : 1) : 60
  const plan = { question: text, metric, cohort, period_days: Math.max(1, days), comparison: null, blocks: CATALOG[metric].blocks.slice(0, 3) }
  return { status: 'draft', plan, threshold: threshold <= 30 ? 30 : 60, interpretation: `Xem ${CATALOG[metric].label} cho nhóm ${COHORTS[cohort]} trong ${plan.period_days} ngày gần nhất.` }
}

// ---------- Câu lệnh SQL chỉ để xem (mẫu cố định, giống backend/finpath/query_templates.py) ----------
const BUCKET = {
  recovery_days: "CASE WHEN recovery_days <= 30 THEN '0-30' WHEN recovery_days <= 60 THEN '31-60' ELSE '61+' END",
  anomaly_level: 'anomaly_level',
}
const COND = { all: '1=1', large_spend: 'amount >= 3000000', has_goal: 'has_goal = 1', no_goal: 'has_goal = 0' }
export function compileSql(plan) {
  const present = plan.metric === 'recovery_days' ? 'recovery_days IS NOT NULL' : 'anomaly_level IS NOT NULL'
  return `SELECT ${BUCKET[plan.metric] || plan.metric} AS bucket,\n       COUNT(DISTINCT user_id) AS cohort_count\nFROM silver_reports\nWHERE occurred_at >= date('now', '-${plan.period_days} days')\n  AND ${COND[plan.cohort]}\n  AND ${present}\nGROUP BY bucket\nORDER BY bucket;`
}

// ---------- Số liệu tổng hợp (mô phỏng Gold) ----------
const BASE = { all: 18400, large_spend: 8200, has_goal: 12600, no_goal: 5800 }
const SHARES = {
  recovery_days: { large_spend: [0.22, 0.38, 0.4], all: [0.34, 0.41, 0.25], has_goal: [0.3, 0.42, 0.28], no_goal: [0.38, 0.38, 0.24] },
  anomaly_level: { large_spend: [0.35, 0.4, 0.25], all: [0.62, 0.28, 0.1], has_goal: [0.58, 0.31, 0.11], no_goal: [0.66, 0.25, 0.09] },
}
const AVG = { large_spend: 47, all: 38, has_goal: 40, no_goal: 36 }
const LABELS = {
  recovery_days: ['Đến 30 ngày', '31 – 60 ngày', 'Trên 60 ngày'],
  anomaly_level: ['Mức thấp', 'Mức vừa', 'Mức cao'],
}
const BANDS = {
  large_spend: [['Khoản chi từ 3 đến 5 triệu ₫', 0.51, 0.31], ['Khoản chi từ 5 đến 10 triệu ₫', 0.35, 0.45], ['Khoản chi trên 10 triệu ₫', 0.14, 0.6]],
  other: [['Khoản chi dưới 3 triệu ₫', 0.56, 0.14], ['Khoản chi từ 3 đến 5 triệu ₫', 0.22, 0.31], ['Khoản chi từ 5 đến 10 triệu ₫', 0.15, 0.45], ['Khoản chi trên 10 triệu ₫', 0.07, 0.6]],
}

export function computeSnapshot(plan) {
  const meta = CATALOG[plan.metric]
  if (!meta?.available) return { status: 'unsupported_metric', metric: plan.metric }
  const count = Math.round(BASE[plan.cohort] * (plan.period_days >= 90 ? 1 : Math.max(0.1, plan.period_days / 90)))
  if (count < MIN_COHORT) return { status: 'suppressed', minimum_cohort: MIN_COHORT, cohort_count: count }
  const shares = SHARES[plan.metric][plan.cohort]
  const buckets = shares.map((s, i) => ({ key: i, label: LABELS[plan.metric][i], share: s, count: Math.round(count * s) }))
  const bands = (plan.cohort === 'large_spend' ? BANDS.large_spend : BANDS.other).map(([label, s, rate]) => ({ label, count: Math.round(count * s), rate }))
  return {
    status: 'ready',
    cohort_count: count,
    updated: 'hôm nay 08:00',
    metric: plan.metric,
    buckets,
    bands,
    kpi: { value: plan.metric === 'recovery_days' ? AVG[plan.cohort] : Math.round(shares[2] * 100), unit: meta.unit },
  }
}

// ---------- Bộ dashboard có sẵn (mô phỏng) ----------
const at = (daysAgo, h, m) => {
  const d = new Date()
  d.setDate(d.getDate() - daysAgo)
  d.setHours(h, m, 0, 0)
  return d.toISOString()
}
const mk = (id, owner, ownerName, name, plan, updated, shared = true) => ({
  id, owner_id: owner, owner_name: ownerName, name, description: '', shared, keep_filters: true, saved: true, updated_at: updated,
  plan: { comparison: null, ...plan }, threshold: 60,
})

export function seedDashboards(ownerId) {
  return [
    mk('d1', ownerId, 'Admin A', 'Thời gian phục hồi sau khoản chi lớn', { question: 'Nhóm nào thường mất hơn 2 tháng để phục hồi sau khoản chi lớn?', metric: 'recovery_days', cohort: 'large_spend', period_days: 90, blocks: ['distribution', 'kpi', 'cohort_bar'] }, at(0, 9, 10), false),
    mk('d2', ownerId, 'Admin A', 'Mức bất thường theo nhóm có mục tiêu', { question: 'Mức bất thường của người có mục tiêu trong 30 ngày', metric: 'anomaly_level', cohort: 'has_goal', period_days: 30, blocks: ['distribution', 'cohort_bar'] }, at(1, 16, 40), false),
    mk('d3', 'admin-b', 'Admin B', 'Phục hồi của người có mục tiêu', { question: 'Thời gian phục hồi của người có mục tiêu trong 60 ngày', metric: 'recovery_days', cohort: 'has_goal', period_days: 60, blocks: ['distribution', 'kpi'] }, at(3, 14, 20)),
    mk('d4', 'admin-c', 'Admin C', 'Phục hồi của mọi nhóm trong 30 ngày', { question: 'Thời gian phục hồi của mọi người trong 30 ngày', metric: 'recovery_days', cohort: 'all', period_days: 30, blocks: ['distribution', 'kpi'] }, at(4, 11, 5)),
    mk('d5', 'admin-b', 'Admin B', 'Phục hồi của người chưa có mục tiêu', { question: 'Thời gian phục hồi của người chưa có mục tiêu', metric: 'recovery_days', cohort: 'no_goal', period_days: 90, blocks: ['distribution', 'cohort_bar'] }, at(8, 17, 30)),
  ]
}

const pad = (n) => String(n).padStart(2, '0')
/** "Hôm nay 09:10", "Hôm qua 16:40", hoặc "08/05". */
export function relTime(iso) {
  const d = new Date(iso)
  const now = new Date()
  const days = Math.round((new Date(now.getFullYear(), now.getMonth(), now.getDate()) - new Date(d.getFullYear(), d.getMonth(), d.getDate())) / 864e5)
  const hm = `${pad(d.getHours())}:${pad(d.getMinutes())}`
  return days <= 0 ? `Hôm nay ${hm}` : days === 1 ? `Hôm qua ${hm}` : `${pad(d.getDate())}/${pad(d.getMonth() + 1)}`
}

/** Hai nhãn bộ lọc ngắn của một dashboard: "90 ngày gần nhất" và tên nhóm. */
export const filterChips = (def) => [`${def.plan.period_days} ngày gần nhất`, COHORT_CHIP[def.plan.cohort]]
