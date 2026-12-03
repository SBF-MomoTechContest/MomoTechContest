const url = process.env.VITE_API_BASE_URL
let parsed
try { parsed = new URL(url) } catch { /* Report a single actionable configuration error below. */ }
if (!parsed || parsed.protocol !== 'https:' || parsed.pathname !== '/api' || parsed.search || parsed.hash || parsed.username || parsed.password) {
  console.error('Set VITE_API_BASE_URL to the HTTPS Render origin plus /api, for example https://your-service.onrender.com/api')
  process.exit(1)
}
