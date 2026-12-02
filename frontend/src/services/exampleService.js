import apiClient from './apiClient.js'
import { USE_MOCK } from '../config/env.js'
import { mockHealth } from '../mocks/exampleMock.js'

// ====== MẪU CHO BE: mỗi hàm = một endpoint ======
// Quy ước: ghi rõ endpoint, dữ liệu gửi lên (input), dữ liệu trả về (output).
// Khi USE_MOCK=false, hàm sẽ gọi API thật; không phải sửa gì ở giao diện.

/**
 * Kiểm tra BE còn sống.
 * Endpoint: GET /api/health
 * Output:   { status: "ok", message: string }
 */
export async function getHealth() {
  if (USE_MOCK) return mockHealth
  const { data } = await apiClient.get('/health')
  return data
}
