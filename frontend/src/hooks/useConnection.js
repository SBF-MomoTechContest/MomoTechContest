import { useEffect } from 'react'
import useUserData from './useUserData.js'

const WAIT_MS = 4000

// Trạng thái kết nối nguồn dữ liệu. Đang "chờ" thì sau vài giây tự chuyển sang "đã nhận" (mô phỏng).
// Trả về [connection, setConnection, hasData].
export default function useConnection() {
  const [connection, setConnection] = useUserData('connection')
  useEffect(() => {
    if (connection.status !== 'waiting') return undefined
    const left = Math.max(300, WAIT_MS - (Date.now() - (connection.startedAt || 0)))
    const t = setTimeout(() => setConnection({ ...connection, status: 'received', received: 3, apps: connection.apps.map((a) => ({ ...a, last: 'hôm nay' })) }), left)
    return () => clearTimeout(t)
  }, [connection, setConnection])
  return [connection, setConnection, connection.status === 'received']
}
