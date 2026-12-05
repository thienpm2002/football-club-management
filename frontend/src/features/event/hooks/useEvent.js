import { useEffect, useState } from 'react'
import eventService from '@/features/event/services/event.service'

// Trả về { event, isLoading, error, reload } cho 1 sự kiện. Đổi id sẽ tự về trạng thái đang tải.
function useEvent(id) {
  const [reloadKey, setReloadKey] = useState(0)
  const [result, setResult] = useState({ key: null, event: null, error: null })
  const key = `${id}:${reloadKey}`

  useEffect(() => {
    let cancelled = false

    eventService
      .getById(id)
      .then((event) => {
        if (!cancelled) setResult({ key, event, error: null })
      })
      .catch((error) => {
        if (!cancelled) setResult({ key, event: null, error })
      })

    return () => {
      cancelled = true
    }
  }, [id, key])

  const isCurrent = result.key === key

  return {
    event: isCurrent ? result.event : null,
    error: isCurrent ? result.error : null,
    isLoading: !isCurrent,
    reload: () => setReloadKey((current) => current + 1),
  }
}

export default useEvent