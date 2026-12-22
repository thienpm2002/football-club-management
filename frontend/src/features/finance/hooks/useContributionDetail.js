import { useEffect } from 'react'
import {
  keepPreviousData,
  useQuery,
} from '@tanstack/react-query'

import contributionService from '@/features/finance/services/contribution.service'
import paymentService from '@/features/finance/services/payment.service'
import { financeKeys } from '@/features/finance/queries/finance.keys'

import useUrlFilters from '@/shared/hooks/useUrlFilters'

export const CONTRIBUTION_PAYMENT_PAGE_SIZES = [
  5,
  10,
  20,
]

const DEFAULTS = {
  page: 1,
  size: 10,
}

function normalizePaymentPage(response) {
  const payload = response?.data ?? response
  const pagination = payload?.pagination ?? {}

  const items = Array.isArray(payload?.items)
    ? payload.items
    : []

  const total = pagination.totalElements ?? 0
  const size = pagination.size ?? DEFAULTS.size

  return {
    items,
    total,
    totalPages:
      pagination.totalPages ??
      Math.ceil(total / size),
  }
}

function useContributionDetail(contributionId) {
  const filters = useUrlFilters(DEFAULTS, {
    size: CONTRIBUTION_PAYMENT_PAGE_SIZES,
  })

  const { page, size } = filters.values

  const detailQuery = useQuery({
    queryKey: financeKeys.contributionDetail(
      contributionId,
    ),

    queryFn: async () => {
      const response =
        await contributionService.getDetail(
          contributionId,
        )

      return response?.data ?? response
    },

    enabled: Boolean(contributionId),
  })

  const paymentQuery = useQuery({
    queryKey: financeKeys.contributionPaymentList(
      contributionId,
      {
        page: page - 1,
        size,
      },
    ),

    queryFn: async () => {
      const response =
        await paymentService.getPayments(
          contributionId,
          {
            page: page - 1,
            size,
          },
        )

      return normalizePaymentPage(response)
    },

    enabled: Boolean(contributionId),
    placeholderData: keepPreviousData,
  })

  const totalPages = Math.max(
    1,
    paymentQuery.data?.totalPages ?? 1,
  )

  useEffect(() => {
    if (paymentQuery.data && page > totalPages) {
      filters.set({ page: totalPages })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paymentQuery.data, page, totalPages])

  return {
    contribution: detailQuery.data,

    payments: paymentQuery.data?.items ?? [],
    paymentTotal: paymentQuery.data?.total ?? 0,

    page,
    size,

    isDetailLoading: detailQuery.isLoading,
    isDetailFetching: detailQuery.isFetching,
    detailError: detailQuery.error,

    isPaymentsLoading: paymentQuery.isLoading,
    isPaymentsFetching: paymentQuery.isFetching,
    paymentsError: paymentQuery.error,

    reloadDetail: detailQuery.refetch,
    reloadPayments: paymentQuery.refetch,

    changePage: (value) =>
      filters.set({ page: value }),

    changePageSize: (value) =>
      filters.set({ size: value }),
  }
}

export default useContributionDetail
