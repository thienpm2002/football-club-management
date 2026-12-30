import { useEffect } from 'react'

import useEventMatches from '@/features/event/hooks/useEventMatches'
import { MATCH_STATUS_FILTERS } from '@/features/event/lib/matches'
import useUrlFilters from '@/shared/hooks/useUrlFilters'
import useDebouncedValue from '@/shared/hooks/useDebouncedValue'

export const MATCH_PAGE_SIZES = [10, 20, 50]

const DEFAULTS = { keyword: '', status: 'ALL', page: 1, size: 10 }
const ALLOWED = {
  status: MATCH_STATUS_FILTERS.map((item) => item.value),
  size: MATCH_PAGE_SIZES,
}

function useManagerEventMatches(eventId) {
  const filters = useUrlFilters(DEFAULTS, ALLOWED)
  const { keyword, status, page, size } = filters.values

  const query = useEventMatches(eventId, {
    keyword: useDebouncedValue(keyword),
    status: status === 'ALL' ? undefined : status,
    page: page - 1,
    size,
  })

  useEffect(() => {
    if (!query.isFetching && query.totalPages > 0 && page > query.totalPages) {
      filters.set({ page: query.totalPages })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query.isFetching, query.totalPages, page])

  return {
    ...query,
    keyword,
    status,
    page,
    size,
    isFiltered: keyword.trim() !== '' || status !== 'ALL',
    setKeyword: (value) => filters.set({ keyword: value }),
    setStatus: (value) => filters.set({ status: value }),
    changePage: (value) => filters.set({ page: value }),
    changePageSize: (value) => filters.set({ size: value }),
    resetFilters: filters.reset,
  }
}

export default useManagerEventMatches