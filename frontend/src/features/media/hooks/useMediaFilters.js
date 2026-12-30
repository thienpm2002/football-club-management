import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { DEFAULT_MEDIA_EVENT, DEFAULT_MEDIA_TYPE } from '@/features/media/lib/media'

const TYPE_VALUES = ['all', 'photo', 'video', 'match']

// Loại, sự kiện và trang nằm trên URL (?type=video&event=7&page=2). Từ khóa chỉ giữ trong state.
function useMediaFilters() {
  const [params, setParams] = useSearchParams()
  const [search, setSearchState] = useState('')

  const rawType = params.get('type')
  const type = TYPE_VALUES.includes(rawType) ? rawType : DEFAULT_MEDIA_TYPE
  const eventId = params.get('event') ?? DEFAULT_MEDIA_EVENT
  const page = Math.max(1, Number.parseInt(params.get('page'), 10) || 1)

  function update(patch) {
    const next = new URLSearchParams(params)
    const defaults = { type: DEFAULT_MEDIA_TYPE, event: DEFAULT_MEDIA_EVENT, page: 1 }

    for (const [key, value] of Object.entries(patch)) {
      if (value === null || value === defaults[key]) next.delete(key)
      else next.set(key, String(value))
    }

    if (!('page' in patch)) next.delete('page') // đổi bộ lọc thì về trang 1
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
    type,
    eventId,
    search,
    page,
    setType: (value) => update({ type: value }),
    setEventId: (value) => update({ event: value }),
    setPage: (value) => update({ page: value }),
    setSearch,
    reset,
  }
}

export default useMediaFilters