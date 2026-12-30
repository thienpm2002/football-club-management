import {
  keepPreviousData,
  useQuery,
} from '@tanstack/react-query'

import eventService from '@/features/event/services/event.service'
import { eventKeys } from '@/features/event/queries/event.keys'

function useEvents({
  keyword = '',
  status,
  fromDate,
  toDate,
  page = 0,
  size = 100,
  sortBy = 'startAt',
  sortDirection = 'DESC',
} = {}) {
  const params = {
    keyword: keyword.trim(),
    status,
    fromDate,
    toDate,
    page,
    size,
    sortBy,
    sortDirection,
  }

  const query = useQuery({
    queryKey: eventKeys.list(params),
    queryFn: () => eventService.list(params),
    placeholderData: keepPreviousData,
  })

  const pagination = query.data?.pagination ?? {}

  return {
    events: query.data?.items ?? [],
    pagination,

    totalElements: pagination.totalElements ?? 0,
    totalPages: pagination.totalPages ?? 0,

    isLoading: query.isLoading,
    isFetching: query.isFetching,
    error: query.error,

    reload: query.refetch,
  }
}

export default useEvents
