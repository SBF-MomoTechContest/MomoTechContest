import { useCallback, useEffect, useState } from 'react'
import { readData, writeData } from '../services/userData.js'

// Dùng như useState nhưng dữ liệu được lưu theo tài khoản và đồng bộ giữa các màn hình.
//   const [goals, setGoals] = useUserData('goals')
export default function useUserData(key) {
  const [value, setValue] = useState(() => readData(key))

  useEffect(() => {
    const sync = (e) => {
      if (!e.detail || e.detail === key || e.detail === '*') setValue(readData(key))
    }
    window.addEventListener('sbf-data', sync)
    return () => window.removeEventListener('sbf-data', sync)
  }, [key])

  const set = useCallback(
    (next) => {
      const resolved = typeof next === 'function' ? next(readData(key)) : next
      writeData(key, resolved)
    },
    [key],
  )

  return [value, set]
}
