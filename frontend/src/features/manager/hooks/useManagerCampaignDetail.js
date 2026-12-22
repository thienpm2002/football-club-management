import { useQuery } from '@tanstack/react-query'

import managerFinanceService from '@/features/manager/services/managerFinance.service'
import { managerFinanceKeys } from '@/features/manager/queries/manager-finance.keys'

function useManagerCampaignDetail(campaignId) {
  return useQuery({
    queryKey: managerFinanceKeys.detail(campaignId),

    queryFn: () =>
      managerFinanceService.getCampaignDetail(campaignId),

    enabled: Boolean(campaignId),
  })
}

export default useManagerCampaignDetail
