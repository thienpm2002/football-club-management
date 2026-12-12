import { useEffect } from 'react'
import { keepPreviousData, useQuery } from '@tanstack/react-query'

import membershipService from '@/features/membership/services/membership.service'
import useDebouncedValue from '@/shared/hooks/useDebouncedValue'
import useUrlFilters from '@/shared/hooks/useUrlFilters'

import { membershipKeys } from '@/features/membership/queries/membership.keys'

const PAGE_SIZES = [12, 24, 48]

const DEFAULTS = {
  keyword: '',
  page: 1,
  size: 12,
}

function normalizeMemberPage(response) {
  const payload = response?.data ?? response
  const pagination = payload?.pagination ?? {}
  const items = Array.isArray(payload?.items) ? payload.items : []

  const totalElements = pagination.totalElements ?? 0
  const size = pagination.size ?? DEFAULTS.size

  return {
    items,
    page: pagination.page ?? 0,
    size,
    totalElements,
    totalPages:
      pagination.totalPages ?? Math.ceil(totalElements / size),
  }
}

function useMembershipMembers() {
  const filters = useUrlFilters(DEFAULTS, {
    size: PAGE_SIZES,
  })

  const { keyword, page, size } = filters.values
  const debouncedKeyword = useDebouncedValue(keyword)

  const membersQuery = useQuery({
    queryKey: membershipKeys.publicMemberList({
      keyword: debouncedKeyword.trim(),
      page: page - 1,
      size,
    }),

    queryFn: async () => {
      const response = await membershipService.getMembers({
        keyword: debouncedKeyword,
        page: page - 1,
        size,
      })

      return normalizeMemberPage(response)
    },

    placeholderData: keepPreviousData,
  })

  const totalPages = Math.max(
    1,
    membersQuery.data?.totalPages ?? 1,
  )

  // Đưa người dùng về trang cuối nếu dữ liệu thay đổi
  // khiến trang hiện tại không còn tồn tại.
  useEffect(() => {
    if (membersQuery.data && page > totalPages) {
      filters.set({ page: totalPages })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [membersQuery.data, page, totalPages])

  return {
    members: membersQuery.data?.items ?? [],

    keyword,
    page,
    size,

    totalElements: membersQuery.data?.totalElements ?? 0,
    totalPages,

    isLoading: membersQuery.isLoading,
    isFetching: membersQuery.isFetching,
    error: membersQuery.error,

    reload: membersQuery.refetch,

    setKeyword: (value) => filters.set({ keyword: value }),
    changePage: (nextPage) => filters.set({ page: nextPage }),
    changePageSize: (nextSize) => filters.set({ size: nextSize }),

    resetFilters: filters.reset,
  }
}

export default useMembershipMembers
