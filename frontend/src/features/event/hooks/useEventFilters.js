import { useState } from 'react'

import { EVENT_STATUS_FILTERS } from '@/features/event/lib/events'
import useUrlFilters from '@/shared/hooks/useUrlFilters'

const DEFAULTS = { status: 'ALL', page: 1 }
const ALLOWED = { status: EVENT_STATUS_FILTERS.map((item) => item.value) }

function useEventFilters() {
  const filters = useUrlFilters(DEFAULTS, ALLOWED)
  const [search, setSearchState] = useState('')
  const { status, page } = filters.values

  return {
    status,
    page,
    search,
    setStatus: (value) => filters.set({ status: value }),
    setPage: (value) => filters.set({ page: value }),
    setSearch: (value) => {
      setSearchState(value)
      if (page !== 1) filters.set({ page: 1 })
    },
    reset: () => {
      setSearchState('')
      filters.reset()
    },
  }
}

export default useEventFilters
