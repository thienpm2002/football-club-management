import { useState } from 'react'
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'

import managerMembershipService from '@/features/manager/services/managerMembership.service'
import { membershipKeys } from '@/features/membership/queries/membership.keys'

function useManagerMembers(params) {
  const queryClient = useQueryClient()
  const [detailMembershipId, setDetailMembershipId] = useState(null)

  // Danh sách thành viên.
  const list = useQuery({
    queryKey: membershipKeys.managerMemberList(params),
    queryFn: () => managerMembershipService.list(params),
    placeholderData: keepPreviousData,
  })

  // Thống kê thành viên.
  const summary = useQuery({
    queryKey: membershipKeys.managerMemberSummary(),
    queryFn: () => managerMembershipService.getSummary(),
  })

  // Chi tiết thành viên.
  const detail = useQuery({
    queryKey: membershipKeys.managerMemberDetail(detailMembershipId),
    queryFn: () =>
      managerMembershipService.getDetail(detailMembershipId),
    enabled: detailMembershipId != null,
  })

  // Cho thành viên rời CLB.
  const removeMutation = useMutation({
    mutationFn: (membershipId) =>
      managerMembershipService.remove(membershipId),

    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: membershipKeys.managerMembers(),
        }),

        queryClient.invalidateQueries({
          queryKey: membershipKeys.managerMemberHistory(),
        }),

        queryClient.invalidateQueries({
          queryKey: membershipKeys.publicMembers(),
        }),
      ])
    },
  })

  return {
    // Danh sách.
    data: list.data,
    items: list.data?.items ?? [],
    pagination: list.data?.pagination ?? null,
    total:
      list.data?.pagination?.totalElements ??
      list.data?.pagination?.total ??
      0,
    isLoading: list.isLoading,
    isFetching: list.isFetching,
    error: list.error,
    reload: list.refetch,

    // Thống kê.
    summary: summary.data,
    summaryLoading: summary.isLoading,
    summaryFetching: summary.isFetching,
    summaryError: summary.error,
    reloadSummary: summary.refetch,

    // Chi tiết.
    detailMember: detail.data ?? null,
    detailLoading:
      detailMembershipId != null && detail.isLoading,
    detailError: detail.error,
    openDetails: setDetailMembershipId,
    closeDetails: () => setDetailMembershipId(null),
    retryDetails: detail.refetch,

    // Thao tác.
    remove: removeMutation.mutateAsync,
  }
}

export default useManagerMembers
