
import { useEffect } from 'react'
import { keepPreviousData, useQuery } from '@tanstack/react-query'

import contributionService from '@/features/finance/services/contribution.service'
import { financeKeys } from '@/features/finance/queries/finance.keys'

import useDebouncedValue from '@/shared/hooks/useDebouncedValue'
import useUrlFilters from '@/shared/hooks/useUrlFilters'

export const CONTRIBUTION_PAGE_SIZES = [5, 10, 20]

const CONTRIBUTION_STATUSES = [
  'PENDING',
  'CONFIRMED',
  'CANCELLED',
]

const DEFAULTS = {
  keyword: '',
  status: 'ALL',
  page: 1,
  size: 10,
}

function normalizeContributionPage(response) {
  const payload = response?.data ?? response
  const pagination = payload?.pagination ?? {}

  const items = Array.isArray(payload?.items)
    ? payload.items
    : []

  const totalElements = pagination.totalElements ?? 0
  const size = pagination.size ?? DEFAULTS.size

  return {
    items,
    page: pagination.page ?? 0,
    size,
    totalElements,
    totalPages:
      pagination.totalPages ??
      Math.ceil(totalElements / size),
  }
}

function useMyContributions() {
  const filters = useUrlFilters(DEFAULTS, {
    status: ['ALL', ...CONTRIBUTION_STATUSES],
    size: CONTRIBUTION_PAGE_SIZES,
  })

  const {
    keyword,
    status,
    page,
    size,
  } = filters.values

  const debouncedKeyword = useDebouncedValue(keyword)

  const query = useQuery({
    queryKey: financeKeys.myContributionList({
      keyword: debouncedKeyword.trim(),
      status,
      page: page - 1,
      size,
    }),

    queryFn: async () => {
      const response =
        await contributionService.getMyContributions({
          keyword: debouncedKeyword,
          status: status === 'ALL' ? undefined : status,
          page: page - 1,
          size,
        })

      return normalizeContributionPage(response)
    },

    placeholderData: keepPreviousData,
  })

  const totalPages = Math.max(
    1,
    query.data?.totalPages ?? 1,
  )

  useEffect(() => {
    if (query.data && page > totalPages) {
      filters.set({ page: totalPages })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query.data, page, totalPages])

  return {
    contributions: query.data?.items ?? [],

    keyword,
    status,
    page,
    size,

    totalElements: query.data?.totalElements ?? 0,
    totalPages,

    isLoading: query.isLoading,
    isFetching: query.isFetching,
    error: query.error,

    reload: query.refetch,

    setKeyword: (value) =>
      filters.set({ keyword: value }),

    setStatus: (value) =>
      filters.set({ status: value }),

    changePage: (value) =>
      filters.set({ page: value }),

    changePageSize: (value) =>
      filters.set({ size: value }),

    resetFilters: filters.reset,
  }
}

export default useMyContributions
