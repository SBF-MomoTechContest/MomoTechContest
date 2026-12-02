import { Link } from 'react-router-dom'

export default function NotFound() {
  return (
    <main className="mx-auto max-w-2xl p-8">
      <h1 className="text-2xl font-bold">404 — Không tìm thấy trang</h1>
      <Link to="/" className="mt-4 inline-block text-blue-600 underline">
        Về trang chủ
      </Link>
    </main>
  )
}
