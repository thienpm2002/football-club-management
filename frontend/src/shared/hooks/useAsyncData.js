import { useCallback, useEffect, useRef, useState } from 'react'

// Tải dữ liệu bất đồng bộ.
// key thay đổi sẽ tự động tải lại.
// Giữ dữ liệu cũ trong lúc tải dữ liệu mới.
function useAsyncData(fetcher, key) {
  const [reloadKey, setReloadKey] = useState(0)
  const [state, setState] = useState({
    data: null,
    error: null,
    doneKey: null,
  })

  // ID của request mới nhất, dùng để bỏ qua response đã lỗi thời.
  const requestIdRef = useRef(0)

  const fullKey = `${key}#${reloadKey}`

  useEffect(() => {
    let cancelled = false
    const requestId = ++requestIdRef.current

    fetcher()
      .then((data) => {
        if (!cancelled && requestId === requestIdRef.current) {
          setState({
            data,
            error: null,
            doneKey: fullKey,
          })
        }
      })
      .catch((error) => {
        if (!cancelled && requestId === requestIdRef.current) {
          setState((current) => ({
            ...current,
            error,
            doneKey: fullKey,
          }))
        }
      })

    return () => {
      cancelled = true
    }

  }, [fetcher, fullKey])

  const isFetching = state.doneKey !== fullKey

  const reload = useCallback(() => {
    setReloadKey((current) => current + 1)
  }, [])

  // Cập nhật dữ liệu hiện tại mà không cần gọi lại API.
  // Đồng thời vô hiệu hóa GET đang chạy để response cũ
  // không ghi đè dữ liệu vừa được cập nhật.
  const updateData = useCallback((updater) => {
    requestIdRef.current += 1

    setState((current) => ({
      data: typeof updater === 'function'
        ? updater(current.data)
        : updater,
      error: null,
      doneKey: fullKey,
    }))
  }, [fullKey])

  return {
    data: state.data,
    error: isFetching ? null : state.error,
    isLoading: state.data === null && isFetching,
    isFetching,
    reload,
    updateData,
  }
}

export default useAsyncData
