import { useEffect, useState } from 'react'
import eventService from '@/features/event/services/event.service'

// Trả về { events, isLoading, error, reload }.
function useEvents() {
  const [state, setState] = useState({ events: [], isLoading: true, error: null })
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let cancelled = false

    eventService
      .list()
      .then((events) => {
        if (!cancelled) setState({ events, isLoading: false, error: null })
      })
      .catch((error) => {
        if (!cancelled) setState({ events: [], isLoading: false, error })
      })

    return () => {
      cancelled = true
    }
  }, [reloadKey])

  function reload() {
    setState((current) => ({ ...current, isLoading: true, error: null }))
    setReloadKey((key) => key + 1)
  }

  return { ...state, reload }
}

export default useEvents