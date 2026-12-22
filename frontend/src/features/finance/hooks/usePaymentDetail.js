import { useQuery } from '@tanstack/react-query'

import paymentService from '@/features/finance/services/payment.service'
import { financeKeys } from '@/features/finance/queries/finance.keys'

function usePaymentDetail(payment) {
  const query = useQuery({
    queryKey: financeKeys.paymentDetail(payment?.id),

    queryFn: async () => {
      const response = await paymentService.getPaymentDetail(
        payment.id,
      )

      return response?.data ?? response
    },

    enabled: Boolean(payment?.id),
  })

  const hasCurrentDetail =
    payment != null &&
    String(query.data?.id) === String(payment.id)

  return {
    detail: hasCurrentDetail ? query.data : null,

    isLoading:
      Boolean(payment) &&
      !hasCurrentDetail &&
      query.isFetching,

    error: query.error,

    reload: query.refetch,
  }
}

export default usePaymentDetail