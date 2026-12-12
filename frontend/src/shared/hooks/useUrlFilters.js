import { useCallback } from 'react'
import { useSearchParams } from 'react-router-dom'

// Bộ lọc lưu trên URL. defaults: { role: 'ALL', page: 1, size: 10 }; allowed: { role: ['ALL','ADMIN'] } để loại giá trị lạ.
// set(patch) tự về trang 1 khi đổi bộ lọc khác (trừ khi patch có page).
function useUrlFilters(defaults, allowed = {}) {
  const [params, setParams] = useSearchParams()

  const values = {}
  for (const [key, fallback] of Object.entries(defaults)) {
    const raw = params.get(key)
    let value = raw ?? fallback

    if (typeof fallback === 'number') {
      value = Number.parseInt(raw, 10)
      if (!Number.isFinite(value) || value < 1) value = fallback
    }
    if (allowed[key] && !allowed[key].map(String).includes(String(value))) value = fallback

    values[key] = value
  }

  const set = useCallback((patch) => {
    const next = new URLSearchParams(params)

    for (const [key, value] of Object.entries(patch)) {
      if (value === undefined || value === null || value === '') {
        next.delete(key)
      } else {
        next.set(key, String(value))
      }
    }

    if (!('page' in patch) && 'page' in defaults) next.delete('page')
    setParams(next)
  }, [params, setParams, defaults])

  const reset = useCallback(() => {
    setParams(new URLSearchParams())
  }, [setParams])

  const isFiltered = Object.keys(defaults).some((key) => key !== 'page' && key !== 'size' && values[key] !== defaults[key])

  return {
    values,
    set,
    reset,
    isFiltered,
  }
}

export default useUrlFilters