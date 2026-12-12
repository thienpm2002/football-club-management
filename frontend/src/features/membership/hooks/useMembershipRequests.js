import { useMutation, useQuery, useQueryClient, keepPreviousData } from '@tanstack/react-query'

import useUrlFilters from '@/shared/hooks/useUrlFilters'

import membershipRequestService from '@/features/membership/services/membershipRequest.service'

import { membershipKeys } from '@/features/membership/queries/membership.keys'

import {
  MEMBERSHIP_REQUEST_STATUS,
  normalizeMembershipRequestPage,
} from '@/features/membership/lib/membership'

const PAGE_SIZE = 10

const DEFAULTS = {
  page: 1,
  size: PAGE_SIZE,
}

function useMembershipRequests() {
  const queryClient = useQueryClient()
  const filters = useUrlFilters(DEFAULTS)

  // Frontend dùng trang bắt đầu từ 1.
  // Backend dùng trang bắt đầu từ 0.
  const { page, size } = filters.values
  const apiPage = page - 1

  const requestsQuery = useQuery({
    queryKey: membershipKeys.myRequestList({
      page: apiPage,
      size,
    }),

    queryFn: async () => {
      const response = await membershipRequestService.getMyRequests({
        page: apiPage,
        size,
      })

      return normalizeMembershipRequestPage(response)
    },

    // Giữ dữ liệu trang trước trong lúc tải trang mới.
    placeholderData: keepPreviousData,
  })

  // Tạo yêu cầu tham gia.
  const createMutation = useMutation({
    mutationFn: async (message) => {
      const normalizedMessage = (message ?? '').trim()

      const response = await membershipRequestService.create({
        message: normalizedMessage || null,
      })

      const created = response?.data ?? response

      return {
        ...created,
        status: created?.status ?? MEMBERSHIP_REQUEST_STATUS.PENDING,
        message: created?.message ?? (normalizedMessage || null),
        createdAt: created?.createdAt ?? new Date().toISOString(),
      }
    },

    onSuccess: async () => {
      // Cập nhật lịch sử của người gửi và danh sách manager.
      await queryClient.invalidateQueries({
        queryKey: membershipKeys.requests(),
      })
    },
  })

  // Hủy yêu cầu đang PENDING.
  const cancelMutation = useMutation({
    mutationFn: () => membershipRequestService.cancel(),

    onSuccess: async () => {
      // Manager cũng phải thấy yêu cầu vừa bị hủy biến mất.
      await queryClient.invalidateQueries({
        queryKey: membershipKeys.requests(),
      })
    },
  })

  const data = requestsQuery.data

  const requests = data?.items ?? []
  const totalPages = Math.max(1, data?.totalPages ?? 1)
  const totalElements = data?.totalElements ?? 0

  async function createRequest(message) {
    const newRequest = await createMutation.mutateAsync(message)

    // Nếu đang ở trang khác, quay về trang đầu.
    if (page !== 1) {
      filters.set({ page: 1 })
    }

    return newRequest
  }

  async function cancelRequest() {
    const currentItems = requestsQuery.data?.items ?? []

    await cancelMutation.mutateAsync()

    // Nếu xóa yêu cầu khiến trang hiện tại không còn dữ liệu,
    // chuyển về trang trước.
    if (currentItems.length <= 1 && page > 1) {
      filters.set({ page: page - 1 })
    }
  }

  function changePage(nextPage) {
    filters.set({ page: nextPage })
  }

  function changePageSize(nextSize) {
    filters.set({ size: nextSize })
  }

  return {
    requests,

    page,
    size,
    totalPages,
    totalElements,

    isLoading: requestsQuery.isLoading,
    isFetching: requestsQuery.isFetching,
    error: requestsQuery.error,

    isCreating: createMutation.isPending,
    isCancelling: cancelMutation.isPending,

    createRequest,
    cancelRequest,
    changePage,
    changePageSize,

    reload: requestsQuery.refetch,
  }
}

export default useMembershipRequests
