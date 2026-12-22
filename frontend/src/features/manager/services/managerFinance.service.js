import api from '@/api/axios'

const BASE_URL = '/contribution-campaigns'

const managerFinanceService = {
  async listCampaigns({
    keyword = '',
    status = 'ALL',
    campaignType = 'ALL',
    page = 1,
    size = 10,
  } = {}) {
    const response = await api.get(`${BASE_URL}/manager`, {
      params: {
        keyword: keyword.trim() || undefined,
        status: status === 'ALL' ? undefined : status,
        campaignType: campaignType === 'ALL' ? undefined : campaignType,
        page: page - 1,
        size,
      },
    })

    return {
      items: response.data?.items ?? [],
      pagination: response.data?.pagination ?? null,
    }
  },

  async getCampaignDetail(campaignId) {
    const response = await api.get(
      `${BASE_URL}/manager/${campaignId}`,
    )

    return response.data
  },

  async createCampaign(payload) {
    const response = await api.post(BASE_URL, payload)
    return response.data
  },

  async updateCampaign(campaignId, payload) {
    const response = await api.put(
      `${BASE_URL}/${campaignId}`,
      payload,
    )

    return response.data
  },

  async activateCampaign(campaignId) {
    await api.patch(`${BASE_URL}/${campaignId}/activate`)
  },

  async closeCampaign(campaignId) {
    await api.patch(`${BASE_URL}/${campaignId}/close`)
  },

  async cancelCampaign(campaignId, reason) {
    await api.patch(`${BASE_URL}/${campaignId}/cancel`, {
      reason,
    })
  },
}

export default managerFinanceService