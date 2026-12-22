import api from '@/api/axios'

const contributionCampaignService = {
  async getMemberCampaigns({
    keyword = '',
    status,
    campaignType,
    page = 0,
    size = 6,
  } = {}) {
    return api.get('/contribution-campaigns', {
      params: {
        keyword: keyword.trim() || undefined,
        status: status || undefined,
        campaignType: campaignType || undefined,
        page,
        size,
      },
    })
  },

  async getMemberCampaignDetail(campaignId) {
    return api.get(`/contribution-campaigns/${campaignId}`)
  },

  async getCampaignMembers(
    campaignId,
    {
      keyword = '',
      status,
      page = 0,
      size = 10,
    } = {},
  ) {
    return api.get(
      `/contribution-campaigns/${campaignId}/members`,
      {
        params: {
          keyword: keyword.trim() || undefined,
          status: status || undefined,
          page,
          size,
        },
      },
    )
  },
}

export default contributionCampaignService