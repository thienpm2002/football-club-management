import { useQuery } from '@tanstack/react-query'

import matchService from '@/features/event/services/match.service'
import { matchKeys } from '@/features/event/queries/match.keys'

function useMatch(matchId) {
  const query = useQuery({
    queryKey: matchKeys.detail(matchId),

    queryFn: () => matchService.getById(matchId),

    enabled: Boolean(matchId),
  })

  return {
    match: query.data ?? null,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    error: query.error,
    reload: query.refetch,
  }
}

export default useMatch
