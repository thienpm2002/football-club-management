import { useEffect, useState } from 'react'

// Tải dữ liệu bất đồng bộ. `key` đổi (vd: JSON bộ lọc) thì tải lại.
// Trả về: data (giữ dữ liệu cũ khi đang tải trang mới), isLoading (lần tải đầu), isFetching (đang tải bất kỳ), error, reload.
function useAsyncData(fetcher, key) {
  const [reloadKey, setReloadKey] = useState(0)
  const [state, setState] = useState({ data: null, error: null, doneKey: null })
  const fullKey = `${key}#${reloadKey}`

  useEffect(() => {
    let cancelled = false

    fetcher()
      .then((data) => {
        if (!cancelled) setState({ data, error: null, doneKey: fullKey })
      })
      .catch((error) => {
        if (!cancelled) setState((current) => ({ ...current, error, doneKey: fullKey }))
      })

    return () => {
      cancelled = true
    }
    // fetcher luôn lấy theo render hiện tại; chỉ chạy lại khi key đổi.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fullKey])

  const isFetching = state.doneKey !== fullKey

  return {
    data: state.data,
    error: isFetching ? null : state.error,
    isLoading: state.data === null && isFetching,
    isFetching,
    reload: () => setReloadKey((current) => current + 1),
  }
}

export default useAsyncData