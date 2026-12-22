import {
  useMutation,
  useQueryClient,
} from '@tanstack/react-query'

import { useNavigate } from 'react-router-dom'

import contributionService from '@/features/finance/services/contribution.service'

import { financeKeys } from '@/features/finance/queries/finance.keys'

import { ROUTES } from '@/routes/paths'

import { toast } from '@/shared/stores/toast.store'

import { getErrorMessage } from '@/shared/lib/errors/api-error'

function useCreateContribution(campaignId) {
  const queryClient = useQueryClient()
  const navigate = useNavigate()

  const createMutation = useMutation({
    mutationFn: (values) =>
      contributionService.create({
        campaignId: Number(campaignId),
        amount: values.amount,
        note: values.note.trim() || null,
      }),

    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: financeKeys.myContributionLists(),
        }),

        queryClient.invalidateQueries({
          queryKey: financeKeys.campaignMembers(campaignId),
        }),
      ])
    },
  })

  async function createContribution(values) {
    if (createMutation.isPending) return false

    try {
      const response =
        await createMutation.mutateAsync(values)

      const contribution = response?.data ?? response

      if (!contribution?.id) {
        throw new Error(
          'Không nhận được thông tin khoản đóng góp vừa tạo.',
        )
      }

      toast.success(
        'Tạo khoản đóng góp thành công',
        'Khoản đóng góp của bạn đã được ghi nhận.',
      )

      navigate(
        ROUTES.FINANCE_CONTRIBUTION_DETAIL(
          contribution.id,
        ),
      )

      return true
    } catch (error) {
      toast.error(
        'Không thể tạo khoản đóng góp',
        getErrorMessage(
          error,
          'Đã xảy ra lỗi khi tạo khoản đóng góp. Vui lòng thử lại.',
        ),
      )

      return false
    }
  }

  return {
    createContribution,

    isCreating: createMutation.isPending,
  }
}

export default useCreateContribution
