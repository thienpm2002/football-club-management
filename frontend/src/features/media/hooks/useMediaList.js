import { keepPreviousData, useQuery } from '@tanstack/react-query'

import mediaService from '@/features/media/services/media.service'
import { mediaKeys } from '@/features/media/queries/media.keys'
import useAuthStore from '@/features/auth/stores/auth.store'

// managed = true: dùng API của manager (thấy cả media đã ẩn).
function useMediaList(params = {}, { managed = false, enabled = true } = {}) {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)
  const query = useQuery({
    queryKey: managed
      ? mediaKeys.managed(params)
      : mediaKeys.list({ ...params, isAuthenticated }),

    queryFn: () =>
      managed ? mediaService.listManaged(params) : mediaService.list(params),

    enabled,
    placeholderData: keepPreviousData,
  })

  const pagination = query.data?.pagination ?? {}

  return {
    items: query.data?.items ?? [],
    pagination,

    totalElements: pagination.totalElements ?? 0,
    totalPages: pagination.totalPages ?? 0,

    isLoading: query.isLoading,
    isFetching: query.isFetching,
    error: query.error,

    reload: query.refetch,
  }
}

export default useMediaList