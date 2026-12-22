import { useQuery } from '@tanstack/react-query'

import contributionCampaignService from '@/features/finance/services/contributionCampaign.service'
import { financeKeys } from '@/features/finance/queries/finance.keys'

function useMemberCampaignDetail(campaignId) {
  return useQuery({
    queryKey: financeKeys.campaignDetail(campaignId),

    queryFn: async () => {
      const response =
        await contributionCampaignService.getMemberCampaignDetail(
          campaignId,
        )

      return response?.data ?? response
    },

    enabled: Boolean(campaignId),
  })
}

export default useMemberCampaignDetail
