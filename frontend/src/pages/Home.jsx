import { Link } from 'react-router-dom'
import { APPS } from '../config/apps.js'
import { USE_MOCK } from '../config/env.js'
import { getHealth } from '../services/exampleService.js'
import useAsync from '../hooks/useAsync.js'

// Trang điều hướng cho nhóm: liệt kê mọi màn hình đã chuyển từ wireframe.
export default function Home() {
  const { data, loading, error } = useAsync(getHealth)

  return (
    <main className="mx-auto max-w-5xl p-8">
      <h1 className="text-3xl font-bold">SBF · Momo Tech Contest</h1>
      <p className="mt-2 text-gray-600">
        Các màn hình đã chuyển từ wireframe. Chế độ dữ liệu: {USE_MOCK ? 'MOCK (dữ liệu giả)' : 'API thật'}.{' '}
        Kết nối BE:{' '}
        {loading ? 'đang kiểm tra…' : error ? <span className="text-red-600">lỗi ({error.message})</span> : `${data.status}`}
      </p>

      {Object.entries(APPS).map(([app, cfg]) => (
        <section key={app} className="mt-8">
          <h2 className="text-2xl font-semibold">{cfg.label}</h2>
          {['main', 'state'].map((kind) => (
            <div key={kind} className="mt-4">
              <h3 className="text-sm font-medium uppercase tracking-wide text-gray-500">
                {kind === 'main' ? 'Trang chính' : 'Tình huống & hộp thoại'}
              </h3>
              <ul className="mt-2 grid gap-2 sm:grid-cols-2">
                {cfg.screens
                  .filter((s) => s.kind === kind)
                  .map((s) => (
                    <li key={s.id} className="rounded-lg border p-3">
                      <Link to={s.path} className="font-medium text-blue-700 underline">
                        {s.caption}
                      </Link>
                      <p className="text-sm text-gray-600">{s.description}</p>
                      <code className="text-xs text-gray-500">{s.path}</code>
                    </li>
                  ))}
              </ul>
            </div>
          ))}
        </section>
      ))}
    </main>
  )
}
