import axios from 'axios'
import { API_BASE_URL } from '../config/env.js'

// Axios dùng chung cho mọi lời gọi API.
// BE cần thêm token, header hay xử lý lỗi chung thì sửa ở đây.
const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
})

apiClient.interceptors.request.use((request) => {
  try {
    const token = JSON.parse(localStorage.getItem('sbf_session') || 'null')?.token
    if (token) request.headers.Authorization = `Bearer ${token}`
  } catch { /* Invalid local state is handled by the route guard. */ }
  return request
})

export default apiClient
