import { useQuery } from '@tanstack/react-query'

import eventService from '@/features/event/services/event.service'
import { eventKeys } from '@/features/event/queries/event.keys'

function useEvent(id) {
  const query = useQuery({
    queryKey: eventKeys.detail(id),
    queryFn: () => eventService.getById(id),
    enabled: Boolean(id),
    refetchInterval: 60_000,
  })

  return {
    event: query.data ?? null,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    error: query.error,
    reload: query.refetch,
  }
}

export default useEvent
