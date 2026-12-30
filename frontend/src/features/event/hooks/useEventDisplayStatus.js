import { useEffect, useState } from 'react'
import { getEventDisplayStatus } from '@/features/event/lib/events'

function useEventDisplayStatus(event) {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(Date.now())
    }, 30_000)

    return () => window.clearInterval(timer)
  }, [])

  return getEventDisplayStatus(event, now)
}

export default useEventDisplayStatus
