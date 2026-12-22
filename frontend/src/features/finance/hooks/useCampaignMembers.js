import { useEffect } from 'react'
import {
  keepPreviousData,
  useQuery,
} from '@tanstack/react-query'

import contributionCampaignService from '@/features/finance/services/contributionCampaign.service'
import { financeKeys } from '@/features/finance/queries/finance.keys'

import useUrlFilters from '@/shared/hooks/useUrlFilters'
import useDebouncedValue from '@/shared/hooks/useDebouncedValue'

export const CAMPAIGN_MEMBER_PAGE_SIZES = [10, 20, 50]

export const CAMPAIGN_MEMBER_STATUSES = [
  'NOT_CREATED',
  'UNPAID',
  'AWAITING_CONFIRMATION',
  'PAID',
]

const DEFAULTS = {
  keyword: '',
  status: 'ALL',
  page: 1,
  size: 10,
}

function normalizeMemberPage(response) {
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

function useCampaignMembers(campaignId) {
  const filters = useUrlFilters(DEFAULTS, {
    status: ['ALL', ...CAMPAIGN_MEMBER_STATUSES],
    size: CAMPAIGN_MEMBER_PAGE_SIZES,
  })

  const {
    keyword,
    status,
    page,
    size,
  } = filters.values

  const debouncedKeyword = useDebouncedValue(keyword)

  const query = useQuery({
    queryKey: financeKeys.campaignMemberList(
      campaignId,
      {
        keyword: debouncedKeyword.trim(),
        status,
        page: page - 1,
        size,
      },
    ),

    queryFn: async () => {
      const response =
        await contributionCampaignService.getCampaignMembers(
          campaignId,
          {
            keyword: debouncedKeyword,
            status: status === 'ALL' ? undefined : status,
            page: page - 1,
            size,
          },
        )

      return normalizeMemberPage(response)
    },

    enabled: Boolean(campaignId),
    placeholderData: keepPreviousData,
  })

  const totalPages = Math.max(
    1,
    query.data?.totalPages ?? 1,
  )

  // Nếu bộ lọc làm trang hiện tại không còn dữ liệu,
  // tự chuyển về trang cuối còn tồn tại.
  useEffect(() => {
    if (query.data && page > totalPages) {
      filters.set({ page: totalPages })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query.data, page, totalPages])

  return {
    items: query.data?.items ?? [],
    total: query.data?.total ?? 0,

    keyword,
    status,
    page,
    size,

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

export default useCampaignMembers
