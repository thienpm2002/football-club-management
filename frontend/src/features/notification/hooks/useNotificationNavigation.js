import { useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'

import userService from '@/features/user/services/user.service'

import {
  invalidateMyMembershipRequests,
  invalidateManagerMembershipRequests,
  invalidateManagerMembers,
  invalidateManagerMemberHistory,
  invalidatePublicMembers,
} from '@/features/membership/queries/membership.invalidation'

import { financeKeys } from '@/features/finance/queries/finance.keys'
import { managerFinanceKeys } from '@/features/manager/queries/manager-finance.keys'

import mediaService from '@/features/media/services/media.service'
import { mediaKeys } from '@/features/media/queries/media.keys'
import { toast } from '@/shared/stores/toast.store'
import { getErrorMessage } from '@/shared/lib/errors/api-error'

import useAuthStore from '@/features/auth/stores/auth.store'
import useLogout from '@/features/auth/hooks/useLogout'
import { ROUTES } from '@/routes/paths'

const MANAGER_ONLY_TYPES = [
  'MEMBERSHIP_REQUEST_CREATED',
  'MEMBERSHIP_REQUEST_CANCELLED',
  'MEMBERSHIP_LEFT',
]

function useNotificationNavigation({ onClose, markAsRead }) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const role = useAuthStore((state) => state.user?.role)
  const logout = useLogout()

  const updateMembershipStatus = useCallback((status) => {
    const authState = useAuthStore.getState()
    const currentUser = authState.user

    if (!currentUser) return

    authState.setUser({
      ...currentUser,
      membershipStatus: status,
    })
  }, [])

  const refreshCurrentUser = useCallback(async () => {
    const response = await userService.getCurrentUser()
    const updatedUser = response?.data

    if (updatedUser) {
      useAuthStore.getState().setUser(updatedUser)
    }

    return updatedUser
  }, [])

  const handleNotificationClick = useCallback(async (item) => {
    if (!item) return

    if (!item.isRead) {
      markAsRead(item.id)
    }

    onClose()

    if (
      MANAGER_ONLY_TYPES.includes(item.type) &&
      role !== 'CLUB_MANAGER'
    ) {
      return
    }

    switch (item.type) {
      case 'MEMBERSHIP_REQUEST_CREATED':
      case 'MEMBERSHIP_REQUEST_CANCELLED': {
        await invalidateManagerMembershipRequests(queryClient)
        navigate(ROUTES.MANAGER_MEMBERSHIP_REQUESTS)
        return
      }

      case 'MEMBERSHIP_REQUEST_APPROVED': {
        updateMembershipStatus('ACTIVE')

        await Promise.all([
          invalidateMyMembershipRequests(queryClient),
          invalidatePublicMembers(queryClient),
        ])

        try {
          await refreshCurrentUser()
        } catch {
          // Giữ trạng thái ACTIVE đã cập nhật tạm thời.
        }

        navigate(ROUTES.MEMBERSHIP_REQUEST_HISTORY)
        return
      }

      case 'MEMBERSHIP_REQUEST_REJECTED': {
        await invalidateMyMembershipRequests(queryClient)
        navigate(ROUTES.MEMBERSHIP_REQUEST_HISTORY)
        return
      }

      case 'MEMBERSHIP_LEFT': {
        await Promise.all([
          invalidateManagerMembers(queryClient),
          invalidateManagerMemberHistory(queryClient),
          invalidatePublicMembers(queryClient),
        ])

        navigate(ROUTES.MANAGER_MEMBER_HISTORY)
        return
      }

      case 'MEMBERSHIP_REMOVED': {
        updateMembershipStatus('LEFT')

        await Promise.all([
          invalidateMyMembershipRequests(queryClient),
          invalidatePublicMembers(queryClient),
        ])

        try {
          await refreshCurrentUser()
        } catch {
          // Giữ trạng thái LEFT đã cập nhật tạm thời.
        }

        navigate(ROUTES.HOME)
        return
      }

      case 'USER_ROLE_CHANGED': {
        await logout({
          to: ROUTES.LOGIN,
          message:
            'Quyền tài khoản của bạn đã thay đổi. Vui lòng đăng nhập lại để tiếp tục.',
        })
        return
      }

      case 'OPEN_CONTRIBUTION_CAMPAIGN':
      case 'CLOSE_CONTRIBUTION_CAMPAIGN':
      case 'CANCEL_CONTRIBUTION_CAMPAIGN': {
        if (
          item.relatedResourceType !== 'CONTRIBUTION_CAMPAIGN' ||
          item.relatedResourceId == null
        ) {
          return
        }

        await Promise.all([
          queryClient.invalidateQueries({
            queryKey: financeKeys.campaigns(),
          }),
          queryClient.invalidateQueries({
            queryKey: managerFinanceKeys.campaigns(),
          }),
        ])

        if (role === 'CLUB_MANAGER') {
          navigate(
            ROUTES.MANAGER_FINANCE_CAMPAIGN_DETAIL(
              item.relatedResourceId,
            ),
          )
        } else {
          navigate(
            ROUTES.FINANCE_CAMPAIGN_DETAIL(
              item.relatedResourceId,
            ),
          )
        }

        return
      }

      case 'PAYMENT_CONFIRMED': {
        if (
          item.relatedResourceType !== 'CONTRIBUTION' ||
          item.relatedResourceId == null
        ) {
          return
        }

        const contributionId = item.relatedResourceId

        await Promise.all([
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
          queryClient.invalidateQueries({
            queryKey: financeKeys.myContributionLists(),
          }),
        ])

        navigate(
          ROUTES.FINANCE_CONTRIBUTION_DETAIL(contributionId),
        )
        return
      }

      case 'PAYMENT_CASH_PENDING':
      case 'PAYMENT_CASH_CANCELLED': {
        if (
          item.relatedResourceType !== 'CONTRIBUTION_CAMPAIGN' ||
          item.relatedResourceId == null
        ) {
          return
        }

        await Promise.all([
          queryClient.invalidateQueries({
            queryKey: financeKeys.campaigns(),
          }),
          queryClient.invalidateQueries({
            queryKey: financeKeys.campaignMembers(
              item.relatedResourceId,
            ),
          }),
          queryClient.invalidateQueries({
            queryKey: managerFinanceKeys.campaigns(),
          }),
        ])

        if (role === 'CLUB_MANAGER') {
          navigate(
            ROUTES.MANAGER_FINANCE_CAMPAIGN_DETAIL(
              item.relatedResourceId,
            ),
          )
        } else {
          navigate(
            ROUTES.FINANCE_CAMPAIGN_DETAIL(
              item.relatedResourceId,
            ),
          )
        }

        return
      }

      case 'EXPENSE_CREATED': {
        if (
          item.relatedResourceType !== 'EXPENSE' ||
          item.relatedResourceId == null
        ) {
          return
        }

        await queryClient.invalidateQueries({
          queryKey: financeKeys.expenses(),
        })

        navigate(`${ROUTES.FINANCE}#expenses`)
        return
      }

      case 'COMMENT_REPLIED': {
        if (item.relatedResourceType !== 'COMMENT' || item.relatedResourceId == null) return

        try {
          // Thông báo chỉ có commentId -> lấy mediaId, rồi lấy matchId.
          const comment = await mediaService.getComment(item.relatedResourceId)
          const media = await mediaService.getById(comment.mediaId)

          await queryClient.invalidateQueries({ queryKey: mediaKeys.comments(comment.mediaId) })

          navigate(`${ROUTES.MATCH_VIDEOS(media.matchId)}?v=${comment.mediaId}&c=${comment.id}`)
        } catch (error) {
          toast.error('Không thể mở bình luận', getErrorMessage(error))
        }
        return
      }

      default:
        return
    }
  }, [
    markAsRead,
    onClose,
    role,
    queryClient,
    navigate,
    logout,
    updateMembershipStatus,
    refreshCurrentUser,
  ])

  return {
    handleNotificationClick,
  }
}

export default useNotificationNavigation
