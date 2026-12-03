import apiClient from './apiClient.js'
import { getSession } from './authService.js'

const userPath = () => `/v1/demo/users/${encodeURIComponent(getSession()?.user_id || '')}`
export const messageOf = (error) => error?.response?.data?.detail?.message || error?.response?.data?.detail || 'Không kết nối được hệ thống. Vui lòng thử lại.'

export async function transactions() { return (await apiClient.get(`${userPath()}/transactions`)).data }
export async function addTransaction(data) { return (await apiClient.post(`${userPath()}/transactions`, data)).data }
export async function getGoal() {
  try { return (await apiClient.get(`${userPath()}/goal`)).data }
  catch (error) { if (error.response?.status === 404) return null; throw error }
}
export async function createGoal(data) { return (await apiClient.post(`${userPath()}/goal`, data)).data }
export async function updateGoal(data) { return (await apiClient.put(`${userPath()}/goal`, data)).data }
export async function deleteGoal() { await apiClient.delete(`${userPath()}/goal`) }
export async function deleteMyData() { await apiClient.delete(`${userPath()}/data`) }
export async function getReport(id) { return (await apiClient.get(`${userPath()}/transactions/${encodeURIComponent(id)}/report`)).data }
export async function evaluate(data) { return (await apiClient.post(`${userPath()}/scenarios/evaluate`, data)).data }
export async function defaults() { return (await apiClient.get('/v1/demo/admin/dashboards/default')).data }
export async function draftDashboard(prompt, metricChoice = null) { return (await apiClient.post('/v1/demo/admin/dashboard/drafts', { prompt, metric_choice: metricChoice })).data }
export async function confirmDashboard(draft) {
  const plan = Object.fromEntries(['question', 'metric', 'cohort', 'period_days', 'comparison', 'blocks'].map((key) => [key, draft[key]]))
  return (await apiClient.post('/v1/demo/admin/dashboard/confirm', { draft_id: draft.draft_id, plan })).data
}
export async function dashboard(id) { return (await apiClient.get(`/v1/demo/admin/dashboard/${encodeURIComponent(id)}`)).data }
export async function savedDashboards() { return (await apiClient.get('/v1/demo/admin/dashboards')).data }
