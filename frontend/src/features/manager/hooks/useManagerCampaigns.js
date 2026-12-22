import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'

import managerFinanceService from '@/features/manager/services/managerFinance.service'

import { managerFinanceKeys } from '@/features/manager/queries/manager-finance.keys'

function useManagerCampaigns(params) {
  const queryClient = useQueryClient()

  const list = useQuery({
    queryKey: managerFinanceKeys.list(params),
    queryFn: () => managerFinanceService.listCampaigns(params),
    placeholderData: keepPreviousData,
  })

  const invalidateCampaigns = async () => {
    await queryClient.invalidateQueries({
      queryKey: managerFinanceKeys.campaigns(),
    })
  }

  const createMutation = useMutation({
    mutationFn: managerFinanceService.createCampaign,
    onSuccess: invalidateCampaigns,
  })

  const updateMutation = useMutation({
    mutationFn: ({ campaignId, payload }) =>
      managerFinanceService.updateCampaign(campaignId, payload),
    onSuccess: invalidateCampaigns,
  })

  const activateMutation = useMutation({
    mutationFn: managerFinanceService.activateCampaign,
    onSuccess: invalidateCampaigns,
  })

  const closeMutation = useMutation({
    mutationFn: managerFinanceService.closeCampaign,
    onSuccess: invalidateCampaigns,
  })

  const cancelMutation = useMutation({
    mutationFn: ({ campaignId, reason }) =>
      managerFinanceService.cancelCampaign(campaignId, reason),
    onSuccess: invalidateCampaigns,
  })

  return {
    data: list.data,
    items: list.data?.items ?? [],
    pagination: list.data?.pagination ?? null,
    total: list.data?.pagination?.totalElements ?? 0,

    isLoading: list.isLoading,
    isFetching: list.isFetching,
    error: list.error,
    reload: list.refetch,

    create: createMutation.mutateAsync,
    update: updateMutation.mutateAsync,
    activate: activateMutation.mutateAsync,
    close: closeMutation.mutateAsync,
    cancel: cancelMutation.mutateAsync,

    isCreating: createMutation.isPending,
    isUpdating: updateMutation.isPending,
    isActivating: activateMutation.isPending,
    isClosing: closeMutation.isPending,
    isCancelling: cancelMutation.isPending,
  }
}

export default useManagerCampaigns