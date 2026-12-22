
import { useEffect, useId } from 'react'

import {
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'

import paymentService from '@/features/finance/services/payment.service'
import { financeKeys } from '@/features/finance/queries/finance.keys'

const FINAL_STATUSES = [
  'SUCCEEDED',
  'FAILED',
  'CANCELLED',
  'EXPIRED',
]

const POLLING_INTERVALS = [
  2000,
  2000,
  3000,
  3000,
  5000,
  5000,
  5000,
]

const MAX_POLL_ATTEMPTS = 8

function isFinalPaymentStatus(status) {
  return FINAL_STATUSES.includes(status)
}

function getPollingInterval(queryState) {
  const payment = queryState.state.data

  if (isFinalPaymentStatus(payment?.status)) {
    return false
  }

  const attempts =
    queryState.state.dataUpdateCount +
    queryState.state.errorUpdateCount

  if (attempts >= MAX_POLL_ATTEMPTS) {
    return false
  }

  return POLLING_INTERVALS[
    Math.max(0, attempts - 1)
  ] ?? 5000
}

function useOnlinePaymentStatus(paymentId) {
  const queryClient = useQueryClient()
  const pollingSessionId = useId()

  const query = useQuery({
    queryKey: [
      ...financeKeys.onlinePayment(paymentId),
      pollingSessionId,
    ],

    queryFn: async () => {
      const response =
        await paymentService.getPaymentDetail(paymentId)

      return response?.data ?? response
    },

    enabled: Boolean(paymentId),
    retry: false,
    refetchInterval: getPollingInterval,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  })

  const payment = query.data

  useEffect(() => {
    if (
      !payment ||
      !isFinalPaymentStatus(payment.status)
    ) {
      return
    }

    const contributionId = payment.contributionId

    queryClient.setQueryData(
      financeKeys.paymentDetail(payment.id),
      payment,
    )

    const invalidations = [
      queryClient.invalidateQueries({
        queryKey: financeKeys.myContributionLists(),
      }),

      queryClient.invalidateQueries({
        queryKey: financeKeys.contributionDetails(),
      }),
    ]

    if (contributionId) {
      invalidations.push(
        queryClient.invalidateQueries({
          queryKey: financeKeys.contributionDetail(
            contributionId,
          ),
        }),

        queryClient.invalidateQueries({
          queryKey: financeKeys.contributionPayments(
            contributionId,
          ),
        }),
      )
    }

    Promise.all(invalidations)
  }, [payment, queryClient])

  const attempts =
    query.dataUpdateCount +
    query.errorUpdateCount

  const pollingFinished =
    payment?.status === 'PENDING' &&
    attempts >= MAX_POLL_ATTEMPTS

  return {
    payment,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isError: query.isError,
    error: query.error,
    pollingFinished,
    attempts,
    reload: query.refetch,
  }
}

export default useOnlinePaymentStatus
