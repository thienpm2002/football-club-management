import {
  useMutation,
  useQueryClient,
} from '@tanstack/react-query'

import contributionService from '@/features/finance/services/contribution.service'

import { financeKeys } from '@/features/finance/queries/finance.keys'

function useContributionActions(contributionId) {
  const queryClient = useQueryClient()

  async function invalidateContributions() {
    await Promise.all([
      queryClient.invalidateQueries({
        queryKey: financeKeys.myContributionLists(),
      }),

      ...(contributionId
        ? [
            queryClient.invalidateQueries({
              queryKey: financeKeys.contributionDetail(contributionId),
            }),
          ]
        : []),
    ])
  }

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }) =>
      contributionService.update(id, payload),

    onSuccess: (response, variables) => {
      const updatedContribution = response?.data

      if (updatedContribution) {
        queryClient.setQueriesData(
          {
            queryKey: financeKeys.myContributionLists(),
          },
          (oldData) => {
            if (!oldData?.items) return oldData

            return {
              ...oldData,
              items: oldData.items.map((item) =>
                item.id === variables.id
                  ? updatedContribution
                  : item,
              ),
            }
          },
        )

        queryClient.setQueryData(
          financeKeys.contributionDetail(variables.id),
          updatedContribution,
        )
      }

      return invalidateContributions()
    },
  })

  const reopenMutation = useMutation({
    mutationFn: contributionService.reopen,
    onSuccess: invalidateContributions,
  })

  const cancelMutation = useMutation({
    mutationFn: ({ id, reason }) =>
      contributionService.cancel(id, reason),

    onSuccess: invalidateContributions,
  })

  return {
    update: updateMutation.mutateAsync,
    reopen: reopenMutation.mutateAsync,
    cancel: cancelMutation.mutateAsync,

    isUpdating: updateMutation.isPending,
    isReopening: reopenMutation.isPending,
    isCancelling: cancelMutation.isPending,
  }
}

export default useContributionActions
