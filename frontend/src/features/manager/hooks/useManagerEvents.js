import {
  keepPreviousData,
  useQuery,
} from '@tanstack/react-query'

import eventService from '@/features/event/services/event.service'
import { eventKeys } from '@/features/event/queries/event.keys'
import useManagerEventActions from '@/features/manager/hooks/useManagerEventActions'

function useManagerEvents(params) {
  const list = useQuery({
    queryKey: eventKeys.list(params),
    queryFn: () => eventService.list(params),
    placeholderData: keepPreviousData,
    refetchInterval: 60_000,
  })

  const actions = useManagerEventActions()
  const pagination = list.data?.pagination ?? null

  return {
    items: list.data?.items ?? [],
    pagination,
    total: pagination?.totalElements ?? 0,
    totalPages: pagination?.totalPages ?? 0,

    isLoading: list.isLoading,
    isFetching: list.isFetching,
    error: list.error,
    reload: list.refetch,

    ...actions,
  }
}

export default useManagerEvents
