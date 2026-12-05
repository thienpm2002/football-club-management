import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  CATEGORY_FILTERS,
  DEFAULT_CATEGORY,
  DEFAULT_TIMING,
  TIMING_FILTERS,
} from '@/features/event/lib/events'

const CATEGORY_VALUES = CATEGORY_FILTERS.map((item) => item.value)
const TIMING_VALUES = TIMING_FILTERS.map((item) => item.value)

// Bộ lọc nằm trên URL (?type=match&time=completed&page=2) nên F5, nút Back và chia sẻ link đều giữ được bộ lọc.
// Ô tìm kiếm chỉ giữ trong state để gõ không bị giật.
function useEventFilters() {
  const [params, setParams] = useSearchParams()
  const [search, setSearchState] = useState('')

  const rawCategory = params.get('type')
  const rawTiming = params.get('time')

  const category = CATEGORY_VALUES.includes(rawCategory) ? rawCategory : DEFAULT_CATEGORY
  const timing = TIMING_VALUES.includes(rawTiming) ? rawTiming : DEFAULT_TIMING
  const page = Math.max(1, Number.parseInt(params.get('page'), 10) || 1)

  // Giá trị bằng mặc định thì bỏ khỏi URL cho gọn. Đổi bộ lọc thì về trang 1.
  function update(patch) {
    const next = new URLSearchParams(params)

    for (const [key, value] of Object.entries(patch)) {
      const defaults = { type: DEFAULT_CATEGORY, time: DEFAULT_TIMING, page: 1 }
      if (value === null || value === defaults[key]) next.delete(key)
      else next.set(key, String(value))
    }

    if (!('page' in patch)) next.delete('page')
    setParams(next)
  }

  function setSearch(value) {
    setSearchState(value)
    if (params.has('page')) update({ page: null })
  }

  function reset() {
    setSearchState('')
    setParams(new URLSearchParams())
  }

  return {
    category,
    timing,
    search,
    page,
    setCategory: (value) => update({ type: value }),
    setTiming: (value) => update({ time: value }),
    setPage: (value) => update({ page: value }),
    setSearch,
    reset,
    isFiltered: category !== DEFAULT_CATEGORY || timing !== DEFAULT_TIMING || search.trim() !== '',
  }
}

export default useEventFilters