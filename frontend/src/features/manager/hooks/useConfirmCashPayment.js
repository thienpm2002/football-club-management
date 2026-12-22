import {
  useMutation,
  useQueryClient,
} from '@tanstack/react-query'

import paymentService from '@/features/finance/services/payment.service'
import { financeKeys } from '@/features/finance/queries/finance.keys'

import { managerFinanceKeys } from '@/features/manager/queries/manager-finance.keys'

function useConfirmCashPayment(campaignId) {
  const queryClient = useQueryClient()

  const mutation = useMutation({
    mutationFn: (paymentId) =>
      paymentService.confirmCash(paymentId),

    onSuccess: async () => {
      await Promise.all([
        // Cập nhật danh sách thành viên đóng góp.
        queryClient.invalidateQueries({
          queryKey: financeKeys.campaignMembers(campaignId),
        }),

        // Cập nhật thông tin chiến dịch phía quản lý.
        queryClient.invalidateQueries({
          queryKey: managerFinanceKeys.detail(campaignId),
        }),

        // Cập nhật danh sách các đợt đóng góp.
        queryClient.invalidateQueries({
          queryKey: managerFinanceKeys.campaigns(),
        }),
      ])
    },
  })

  return {
    confirmCash: mutation.mutateAsync,
    isConfirming: mutation.isPending,
  }
}

export default useConfirmCashPayment
