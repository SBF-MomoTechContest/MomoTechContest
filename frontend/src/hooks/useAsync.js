import { useEffect, useState } from 'react'

// Hook gọi một hàm bất đồng bộ (thường là hàm trong src/services) và theo dõi
// trạng thái: data, loading, error. Dùng: const { data, loading, error } = useAsync(getHealth)
export default function useAsync(asyncFn) {
  const [state, setState] = useState({ data: null, loading: true, error: null })

  useEffect(() => {
    let cancelled = false
    asyncFn()
      .then((data) => !cancelled && setState({ data, loading: false, error: null }))
      .catch((error) => !cancelled && setState({ data: null, loading: false, error }))
    return () => {
      cancelled = true
    }
  }, [asyncFn])

  return state
}
