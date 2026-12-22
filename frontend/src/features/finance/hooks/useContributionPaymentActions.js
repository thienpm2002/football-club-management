import { useRef } from 'react'

import {
  useMutation,
  useQueryClient,
} from '@tanstack/react-query'

import paymentService from '@/features/finance/services/payment.service'
import { financeKeys } from '@/features/finance/queries/finance.keys'

function useContributionPaymentActions(contributionId) {
  const queryClient = useQueryClient()
  const creatingRef = useRef(false)
  const retryingRef = useRef(false)

  async function invalidatePaymentData(targetContributionId) {
    const queries = [
      queryClient.invalidateQueries({
        queryKey: financeKeys.myContributionLists(),
      }),
    ]

    if (targetContributionId) {
      queries.push(
        queryClient.invalidateQueries({
          queryKey: financeKeys.contributionDetail(
            targetContributionId,
          ),
        }),
        queryClient.invalidateQueries({
          queryKey: financeKeys.contributionPayments(
            targetContributionId,
          ),
        }),
      )
    } else {
      queries.push(
        queryClient.invalidateQueries({
          queryKey: financeKeys.contributionDetails(),
        }),
      )
    }

    await Promise.all(queries)
  }

  const createPaymentMutation = useMutation({
    mutationFn: ({ paymentMethod, contributionId: targetId }) => {
      const targetIdResolved = targetId ?? contributionId

      if (!targetIdResolved) {
        throw new Error('Không xác định được khoản đóng góp.')
      }

      return paymentService.createPayment(
        targetIdResolved,
        paymentMethod,
      )
    },

    onSuccess: () => invalidatePaymentData(contributionId),
  })

  const cancelPaymentMutation = useMutation({
    mutationFn: paymentService.cancelPayment,
    onSuccess: () => invalidatePaymentData(contributionId),
  })

  const retryPaymentMutation = useMutation({
    mutationFn: paymentService.retryPayment,

    onSuccess: async (response, paymentId) => {
      const result = response?.data ?? response
      const targetContributionId =
        result?.payment?.contributionId ?? contributionId

      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: financeKeys.paymentDetail(paymentId),
        }),
        invalidatePaymentData(targetContributionId),
      ])
    },
  })

  async function createPayment(variables) {
    if (creatingRef.current) {
      throw new Error('Yêu cầu thanh toán đang được xử lý.')
    }

    creatingRef.current = true

    try {
      return await createPaymentMutation.mutateAsync(variables)
    } finally {
      creatingRef.current = false
    }
  }

  async function retryPayment(paymentId) {
    if (retryingRef.current) {
      throw new Error('Yêu cầu thanh toán lại đang được xử lý.')
    }

    retryingRef.current = true

    try {
      return await retryPaymentMutation.mutateAsync(paymentId)
    } finally {
      retryingRef.current = false
    }
  }

  async function getPendingPayment(targetContributionId) {
    const response = await paymentService.getPayments(
      targetContributionId,
      { page: 0, size: 10 },
    )

    const payload = response?.data ?? response
    const payments = payload?.items ?? []

    return (
      payments.find(
        (payment) => payment.status === 'PENDING',
      ) ?? null
    )
  }

  return {
    createPayment,
    retryPayment,
    cancelPayment: cancelPaymentMutation.mutateAsync,
    getPendingPayment,

    isCreatingPayment: createPaymentMutation.isPending,
    isRetryingPayment: retryPaymentMutation.isPending,
    isCancellingPayment: cancelPaymentMutation.isPending,
  }
}

export default useContributionPaymentActions
