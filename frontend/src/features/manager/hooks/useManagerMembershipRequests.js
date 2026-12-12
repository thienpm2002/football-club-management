import { useState } from 'react'
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'

import managerMembershipRequestService from '@/features/manager/services/managerMembershipRequest.service'
import { membershipKeys } from '@/features/membership/queries/membership.keys'

function useManagerMembershipRequests(params) {
  const queryClient = useQueryClient()
  const [detailRequestId, setDetailRequestId] = useState(null)

  // Danh sách yêu cầu.
  const list = useQuery({
    queryKey: membershipKeys.managerRequestList(params),
    queryFn: () => managerMembershipRequestService.list(params),
    placeholderData: keepPreviousData,
  })

  // Thống kê yêu cầu.
  const summary = useQuery({
    queryKey: membershipKeys.managerRequestSummary(),
    queryFn: () => managerMembershipRequestService.getSummary(),
  })

  // Chi tiết một yêu cầu.
  const detail = useQuery({
    queryKey: membershipKeys.managerRequestDetail(detailRequestId),
    queryFn: () =>
      managerMembershipRequestService.getDetail(detailRequestId),
    enabled: detailRequestId != null,
  })

  // Sau khi duyệt hoặc từ chối:
  // - Cập nhật danh sách và thống kê yêu cầu.
  // - Cập nhật lịch sử yêu cầu của người gửi.
  const invalidateRequestQueries = async () => {
    await queryClient.invalidateQueries({
      queryKey: membershipKeys.requests(),
    })
  }

  // Duyệt yêu cầu.
  const approveMutation = useMutation({
    mutationFn: (requestId) =>
      managerMembershipRequestService.approve(requestId),

    onSuccess: async () => {
      await Promise.all([
        invalidateRequestQueries(),

        // Duyệt thành công sẽ tạo membership ACTIVE.
        queryClient.invalidateQueries({
          queryKey: membershipKeys.managerMembers(),
        }),

        queryClient.invalidateQueries({
          queryKey: membershipKeys.publicMembers(),
        }),
      ])
    },
  })

  // Từ chối yêu cầu.
  const rejectMutation = useMutation({
    mutationFn: ({ requestId, reason }) =>
      managerMembershipRequestService.reject(requestId, reason),

    onSuccess: invalidateRequestQueries,
  })

  return {
    // Danh sách.
    data: list.data,
    items: list.data?.items ?? [],
    pagination: list.data?.pagination ?? null,
    total: list.data?.pagination?.totalElements ?? 0,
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
    detailRequest: detail.data ?? null,
    detailLoading: detailRequestId != null && detail.isLoading,
    detailError: detail.error,
    openDetails: setDetailRequestId,
    closeDetails: () => setDetailRequestId(null),
    retryDetails: detail.refetch,

    // Thao tác.
    approve: (requestId) => approveMutation.mutateAsync(requestId),

    reject: (requestId, reason) =>
      rejectMutation.mutateAsync({ requestId, reason }),
  }
}

export default useManagerMembershipRequests
