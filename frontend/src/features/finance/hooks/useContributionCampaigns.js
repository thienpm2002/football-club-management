import { useEffect } from 'react'
import { keepPreviousData, useQuery } from '@tanstack/react-query'

import contributionCampaignService from '@/features/finance/services/contributionCampaign.service'
import { financeKeys } from '@/features/finance/queries/finance.keys'

import useDebouncedValue from '@/shared/hooks/useDebouncedValue'
import useUrlFilters from '@/shared/hooks/useUrlFilters'

export const CAMPAIGN_PAGE_SIZES = [6, 12, 24]

const CAMPAIGN_STATUSES = [
  'ACTIVE',
  'CLOSED',
  'CANCELLED',
]

const CAMPAIGN_TYPES = [
  'MONTHLY',
  'SUPPLEMENTARY',
]

const DEFAULTS = {
  keyword: '',
  status: 'ALL',
  campaignType: 'ALL',
  page: 1,
  size: 6,
}

function normalizeCampaignPage(response) {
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

export function useContributionCampaigns() {
  const filters = useUrlFilters(DEFAULTS, {
    status: ['ALL', ...CAMPAIGN_STATUSES],
    campaignType: ['ALL', ...CAMPAIGN_TYPES],
    size: CAMPAIGN_PAGE_SIZES,
  })

  const {
    keyword,
    status,
    campaignType,
    page,
    size,
  } = filters.values

  const debouncedKeyword = useDebouncedValue(keyword)

  const query = useQuery({
    queryKey: financeKeys.campaignList({
      keyword: debouncedKeyword.trim(),
      status,
      campaignType,
      page: page - 1,
      size,
    }),

    queryFn: async () => {
      const response =
        await contributionCampaignService.getMemberCampaigns({
          keyword: debouncedKeyword,
          status: status === 'ALL' ? undefined : status,
          campaignType:
            campaignType === 'ALL'
              ? undefined
              : campaignType,
          page: page - 1,
          size,
        })

      return normalizeCampaignPage(response)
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
    campaigns: query.data?.items ?? [],

    keyword,
    status,
    campaignType,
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

    setCampaignType: (value) =>
      filters.set({ campaignType: value }),

    changePage: (value) =>
      filters.set({ page: value }),

    changePageSize: (value) =>
      filters.set({ size: value }),

    resetFilters: filters.reset,
  }
}