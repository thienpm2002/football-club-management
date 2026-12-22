import {
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'

import openingBalanceService from '@/features/finance/services/openingBalance.service'

import { financeKeys } from '@/features/finance/queries/finance.keys'

import { toast } from '@/shared/stores/toast.store'

import { getErrorMessage } from '@/shared/lib/errors/api-error'

function useOpeningBalance() {
  const queryClient = useQueryClient()

  const query = useQuery({
    queryKey: financeKeys.openingBalance(),
    queryFn: openingBalanceService.getCurrent,
  })

  async function refreshFinance() {
    await Promise.all([
      queryClient.invalidateQueries({
        queryKey: financeKeys.openingBalance(),
      }),

      queryClient.invalidateQueries({
        queryKey: financeKeys.summary(),
      }),
    ])
  }

  const createMutation = useMutation({
    mutationFn: openingBalanceService.create,
    onSuccess: refreshFinance,
  })

  const cancelMutation = useMutation({
    mutationFn: ({ id, reason }) =>
      openingBalanceService.cancel(id, reason),

    onSuccess: refreshFinance,
  })

  async function createOpeningBalance(payload) {
    try {
      await createMutation.mutateAsync({
        amount: Number(payload.amount),
        note: payload.note?.trim() || null,
      })

      toast.success(
        'Đã tạo số dư đầu kỳ',
        'Số dư đầu kỳ đã được ghi nhận.',
      )

      return true
    } catch (error) {
      toast.error(
        'Không thể tạo số dư đầu kỳ',
        getErrorMessage(error, 'Vui lòng thử lại.'),
      )

      return false
    }
  }

  async function cancelOpeningBalance(id, reason) {
    try {
      await cancelMutation.mutateAsync({
        id,
        reason: reason.trim(),
      })

      toast.success(
        'Đã hủy số dư đầu kỳ',
        'Số dư đầu kỳ đã được hủy.',
      )

      return true
    } catch (error) {
      toast.error(
        'Không thể hủy số dư đầu kỳ',
        getErrorMessage(error, 'Vui lòng thử lại.'),
      )

      return false
    }
  }

  return {
    openingBalance: query.data ?? null,

    isLoading: query.isLoading,
    isFetching: query.isFetching,
    error: query.error,

    reload: query.refetch,

    createOpeningBalance,
    cancelOpeningBalance,

    isCreating: createMutation.isPending,
    isCancelling: cancelMutation.isPending,
  }
}

export default useOpeningBalance