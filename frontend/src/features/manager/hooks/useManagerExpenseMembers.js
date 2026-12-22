import { useQuery } from '@tanstack/react-query'

import managerMembershipService from '@/features/manager/services/managerMembership.service'
import { membershipKeys } from '@/features/membership/queries/membership.keys'

const MEMBER_PARAMS = {
  page: 1,
  size: 100,
}

function useManagerExpenseMembers() {
  const query = useQuery({
    queryKey: membershipKeys.managerMemberList(MEMBER_PARAMS),

    queryFn: () =>
      managerMembershipService.list(MEMBER_PARAMS),

    staleTime: 5 * 60 * 1000,
  })

  return {
    members: query.data?.items ?? [],
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    error: query.error,
    reload: query.refetch,
  }
}

export default useManagerExpenseMembers
