import apiClient from './apiClient.js'
import { USE_MOCK } from '../config/env.js'
import { computeSnapshot, interpretPrompt } from '../mocks/dashboardMock.js'
import { getSession } from './authService.js'

// ====== Dashboard động (admin) ======
// Khớp API của BE (backend/finpath/api.py). Lưu ý: proxy dev của Vite cần rewrite "/api" khi nối BE thật.

/**
 * Hiểu câu hỏi của admin.
 * Endpoint: POST /v1/demo/admin/dashboard/drafts  { prompt, owner_id }
 * Output:   { status: 'draft', draft_id, question, metric, cohort, period_days, comparison, blocks, interpretation, ... }
 *        hoặc { status: 'needs_clarification', missing, options } hoặc { status: 'forbidden', reason_code }
 * Chế độ MOCK: dùng mocks/dashboardMock.js (thêm các trạng thái nhóm quá nhỏ, truy vấn quá lớn, chưa có chỉ số).
 */
export async function draftDashboard(prompt) {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 350))
    return interpretPrompt(prompt)
  }
  const { data } = await apiClient.post('/v1/demo/admin/dashboard/drafts', { prompt, owner_id: getSession()?.identifier })
  if (data.status !== 'draft') return data
  const { draft_id, question, metric, cohort, period_days, comparison, blocks, interpretation } = data
  return { status: 'draft', draft_id, plan: { question, metric, cohort, period_days, comparison, blocks }, threshold: 60, interpretation }
}

/**
 * Dựng dashboard từ kế hoạch đã xác nhận.
 * Endpoint: POST /v1/demo/admin/dashboard/confirm  { draft_id, plan, owner_id }  -> { definition, snapshot }
 * Lỗi 422 khi chỉ số chưa có số liệu (hiện chỉ recovery_days và anomaly_level).
 */
export async function buildSnapshot(plan) {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 450))
    return computeSnapshot(plan)
  }
  return computeSnapshot(plan) // TODO nối BE: gọi confirm rồi GET /v1/demo/admin/dashboard/{id}
}
