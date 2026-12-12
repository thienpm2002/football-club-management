
import { useState } from 'react'
import {
  keepPreviousData,
  useQuery,
} from '@tanstack/react-query'

import managerMembershipService from '@/features/manager/services/managerMembership.service'
import { membershipKeys } from '@/features/membership/queries/membership.keys'

function useManagerMemberHistory(params) {
  const [detailMembershipId, setDetailMembershipId] = useState(null)

  // Danh sách thành viên đã rời CLB.
  const list = useQuery({
    queryKey: membershipKeys.managerMemberHistoryList(params),
    queryFn: () => managerMembershipService.listHistory(params),
    placeholderData: keepPreviousData,
  })

  // Thống kê lịch sử thành viên.
  const summary = useQuery({
    queryKey: membershipKeys.managerMemberHistorySummary(),
    queryFn: () => managerMembershipService.getHistorySummary(),
  })

  // Chi tiết thành viên.
  const detail = useQuery({
    queryKey: membershipKeys.managerMemberHistoryDetail(
      detailMembershipId,
    ),
    queryFn: () =>
      managerMembershipService.getDetail(detailMembershipId),
    enabled: detailMembershipId != null,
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
  }
}

export default useManagerMemberHistory
