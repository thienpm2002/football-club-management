import {
  keepPreviousData,
  useQuery,
} from '@tanstack/react-query'

import expenseService from '@/features/finance/services/expense.service'
import { financeKeys } from '@/features/finance/queries/finance.keys'

function useExpenses(params, expenseId = null) {
  const list = useQuery({
    queryKey: financeKeys.expenseList(params),
    queryFn: () => expenseService.list(params),
    placeholderData: keepPreviousData,
  })

  const detail = useQuery({
    queryKey: financeKeys.expenseDetail(expenseId),
    queryFn: () => expenseService.getDetail(expenseId),
    enabled: expenseId != null,
  })

  const pagination = list.data?.pagination ?? {}

  return {
    // Danh sách
    data: list.data,
    items: list.data?.items ?? [],
    pagination,
    total: pagination.totalElements ?? 0,
    totalPages: pagination.totalPages ?? 0,
    isLoading: list.isLoading,
    isFetching: list.isFetching,
    error: list.error,
    reload: list.refetch,

    // Chi tiết
    detail: detail.data ?? null,
    detailLoading: expenseId != null && detail.isLoading,
    detailFetching: detail.isFetching,
    detailError: detail.error,
    reloadDetail: detail.refetch,
  }
}

export default useExpenses
