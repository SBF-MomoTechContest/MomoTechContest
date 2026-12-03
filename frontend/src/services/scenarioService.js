import apiClient from './apiClient.js'
import { USE_MOCK } from '../config/env.js'
import { mockEvaluate, mockOptions } from '../mocks/scenarioMock.js'
import { getSession } from './authService.js'

/**
 * Thử một khoản chi/thu giả định.
 * Endpoint BE: POST /v1/demo/users/{user_id}/scenarios/evaluate?tone=neutral|warm|concise
 * Input:  { amount, direction: 'in'|'out', occurred_at (ISO, có múi giờ), goal?: { name, target_amount, target_date, opening_progress } }
 * Output: khung báo cáo { frame_version, kind, label, status, sections[{id, facts}], coverage, lineage }
 * Lưu ý: proxy dev của Vite đang chuyển "/api/..." sang BE mà KHÔNG bỏ tiền tố "/api"; cần thêm rewrite khi nối BE thật.
 * Chế độ MOCK: tính bằng công thức đơn giản trong mocks/scenarioMock.js (không phải model).
 */
export async function evaluateScenario({ kind, amount, date, goal, tone = 'warm' }) {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 450)) // giả lập thời gian tính
    return mockEvaluate({ kind, amount, date, goal })
  }
  const userId = getSession()?.identifier
  const body = {
    amount,
    direction: kind,
    occurred_at: `${date}T12:00:00+07:00`,
    ...(goal ? { goal: { name: goal.name, target_amount: goal.target, target_date: `${goal.date}T00:00:00+07:00`, opening_progress: goal.saved } } : {}),
  }
  const { data } = await apiClient.post(`/v1/demo/users/${userId}/scenarios/evaluate`, body, { params: { tone } })
  return data
}

export const scenarioOptions = (input) => mockOptions(input)
