import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, loadEnv } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // .env nằm ở GỐC REPO (cùng cấp với thư mục frontend/) để FE và BE dùng chung.
  const envDir = '..'
  const env = loadEnv(mode, envDir, '')

  return {
    envDir,
    plugins: [react(), tailwindcss()],
    server: {
      port: 5173,
      // Khi phát triển: FE gọi "/api/..." -> Vite chuyển tiếp sang BE (Python).
      // Nhờ vậy BE không cần bật CORS lúc dev.
      proxy: {
        '/api': {
          target: env.BACKEND_URL || 'http://localhost:8000',
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/api/, ''),
        },
      },
    },
  }
})
