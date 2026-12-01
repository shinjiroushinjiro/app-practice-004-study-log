// 今日の日付。画面を開いたまま日が変わっても、新しい日付になる。
import { useEffect, useState } from 'react'
import { toDateString } from './records.ts'

export function useToday(): string {
  const [today, setToday] = useState(() => toDateString(new Date()))
  useEffect(() => {
    const refresh = () => setToday(toDateString(new Date()))
    const timer = setInterval(refresh, 60_000)
    window.addEventListener('focus', refresh)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      clearInterval(timer)
      window.removeEventListener('focus', refresh)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [])
  return today
}
