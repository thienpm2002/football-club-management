import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'

import membershipService from '@/features/membership/services/membership.service'
import useAuthStore from '@/features/auth/stores/auth.store'
import { membershipKeys } from '@/features/membership/queries/membership.keys'
import { ROUTES } from '@/routes/paths'
import { toast } from '@/shared/stores/toast.store'

import { getErrorMessage } from '@/shared/lib/errors/api-error'

function useLeaveMembership() {
  const queryClient = useQueryClient()
  const navigate = useNavigate()

  const leaveMutation = useMutation({
    mutationFn: () => membershipService.leave(),

    onSuccess: async () => {
      const currentUser = useAuthStore.getState().user

      if (currentUser) {
        useAuthStore.getState().setUser({
          ...currentUser,
          membershipStatus: 'LEFT',
        })
      }

      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: membershipKeys.publicMembers(),
        }),

        queryClient.invalidateQueries({
          queryKey: membershipKeys.managerMembers(),
        }),

        queryClient.invalidateQueries({
          queryKey: membershipKeys.managerMemberHistory(),
        }),
      ])
    },
  })

  async function leaveMembership() {
    if (leaveMutation.isPending) return false

    try {
      await leaveMutation.mutateAsync()

      toast.success(
        'Đã rời khỏi CLB',
        'Trạng thái thành viên của bạn đã được cập nhật.',
      )

      navigate(ROUTES.MEMBERSHIP_REQUEST_HISTORY, {
        replace: true,
      })

      return true
    } catch (error) {
      toast.error(
        'Không thể rời khỏi CLB',
        getErrorMessage(error, 'Không thể rời khỏi CLB lúc này. Vui lòng thử lại.'),
      )

      return false
    }
  }

  return {
    leaveMembership,
    isLeaving: leaveMutation.isPending,
  }
}

export default useLeaveMembership
