import axios from 'axios'
import { API_BASE_URL } from '../config/env.js'

// Axios dùng chung cho mọi lời gọi API.
// BE cần thêm token, header hay xử lý lỗi chung thì sửa ở đây.
const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
})

export default apiClient
