
import { membershipKeys } from '@/features/membership/queries/membership.keys'

export function invalidateMyMembershipRequests(queryClient) {
  return queryClient.invalidateQueries({
    queryKey: membershipKeys.myRequests(),
  })
}

export function invalidateManagerMembershipRequests(queryClient) {
  return queryClient.invalidateQueries({
    queryKey: membershipKeys.managerRequests(),
  })
}

export function invalidateManagerMembers(queryClient) {
  return queryClient.invalidateQueries({
    queryKey: membershipKeys.managerMembers(),
  })
}

export function invalidateManagerMemberHistory(queryClient) {
  return queryClient.invalidateQueries({
    queryKey: membershipKeys.managerMemberHistory(),
  })
}

export function invalidatePublicMembers(queryClient) {
  return queryClient.invalidateQueries({
    queryKey: membershipKeys.publicMembers(),
  })
}
