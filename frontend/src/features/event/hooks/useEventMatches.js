import {
  keepPreviousData,
  useQuery,
} from '@tanstack/react-query'

import matchService from '@/features/event/services/match.service'
import { matchKeys } from '@/features/event/queries/match.keys'

function useEventMatches(
  eventId,
  {
    keyword = '',
    status,
    page = 0,
    size = 6,
    sortBy = 'startAt',
    sortDirection = 'ASC',
  } = {},
) {
  const params = {
    keyword: keyword.trim(),
    status,
    page,
    size,
    sortBy,
    sortDirection,
  }

  const query = useQuery({
    queryKey: matchKeys.eventMatchList(eventId, params),

    queryFn: () =>
      matchService.getEventMatches(eventId, params),

    enabled: Boolean(eventId),

    placeholderData: keepPreviousData,

    refetchInterval: 60_000,
  })

  const pagination = query.data?.pagination ?? {}

  return {
    matches: query.data?.items ?? [],
    pagination,

    totalElements: pagination.totalElements ?? 0,
    totalPages: pagination.totalPages ?? 0,

    isLoading: query.isLoading,
    isFetching: query.isFetching,
    error: query.error,

    reload: query.refetch,
  }
}

export default useEventMatches
