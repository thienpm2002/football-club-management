import { useState } from 'react'
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'

import adminKeys from '@/features/admin/queries/admin.keys'
import auditKeys from '@/features/admin/queries/audit.keys'
import adminService from '@/features/admin/services/admin.service'

function useAdminUsers(params) {
  const queryClient = useQueryClient()
  const [detailUserId, setDetailUserId] = useState(null)

  // Danh sách người dùng
  const list = useQuery({
    queryKey: adminKeys.userList(params),
    queryFn: () => adminService.list(params),
    placeholderData: keepPreviousData,
  })

  // Chi tiết người dùng
  const detail = useQuery({
    queryKey: adminKeys.userDetail(detailUserId),
    queryFn: () => adminService.getDetailsUser(detailUserId),
    enabled: detailUserId != null,
  })

  // Thay đổi vai trò
  const changeRoleMutation = useMutation({
    mutationFn: ({ userId, role }) =>
      adminService.changeRole(userId, role),

    onSuccess: async (_, variables) => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: adminKeys.userLists(),
        }),
        queryClient.invalidateQueries({
          queryKey: adminKeys.userDetail(variables.userId),
        }),
        queryClient.invalidateQueries({
          queryKey: auditKeys.all,
        }),
      ])
    },
  })

  // Thay đổi trạng thái tài khoản
  const changeStatusMutation = useMutation({
    mutationFn: ({ userId, values }) =>
      adminService.changeStatus(userId, values),

    onSuccess: async (_, variables) => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: adminKeys.userLists(),
        }),
        queryClient.invalidateQueries({
          queryKey: adminKeys.userDetail(variables.userId),
        }),
        queryClient.invalidateQueries({
          queryKey: adminKeys.dashboardSummary(),
        }),
        queryClient.invalidateQueries({
          queryKey: auditKeys.all,
        }),
      ])
    },
  })

  const hasCurrentDetail =
    detailUserId != null &&
    String(detail.data?.id) === String(detailUserId)

  return {
    // Danh sách
    data: list.data,
    items: list.data?.items ?? [],
    total: list.data?.total ?? 0,
    isLoading: list.isLoading,
    isFetching: list.isFetching,
    error: list.error,
    reload: list.refetch,

    // Chi tiết
    detailUser: hasCurrentDetail ? detail.data : null,
    detailLoading:
      Boolean(detailUserId) && !hasCurrentDetail && detail.isFetching,
    detailError: detail.error,
    openDetails: setDetailUserId,
    closeDetails: () => setDetailUserId(null),
    retryDetails: detail.refetch,

    // Cập nhật
    changeRole: (userId, role) =>
      changeRoleMutation.mutateAsync({ userId, role }),

    changeStatus: (userId, values) =>
      changeStatusMutation.mutateAsync({ userId, values }),

    isChangingRole: changeRoleMutation.isPending,
    isChangingStatus: changeStatusMutation.isPending,
  }
}

export default useAdminUsers