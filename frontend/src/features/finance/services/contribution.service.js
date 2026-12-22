import api from '@/api/axios'

const contributionService = {
  
  async getMyContributions({
    keyword = '',
    status,
    page = 0,
    size = 10,
  } = {}) {
    return api.get('/contributions/me', {
      params: {
        keyword: keyword.trim() || undefined,
        status: status || undefined,
        page,
        size,
      },
    })
  },

  async create(payload) {
    return api.post('/contributions', payload)
  },

  async getDetail(contributionId) {
    return api.get(`/contributions/${contributionId}`)
  },

  async update(contributionId, payload) {
    return api.put(
      `/contributions/${contributionId}`,
      payload,
    )
  },

  async reopen(contributionId) {
    return api.post(
      `/contributions/${contributionId}/reopen`,
    )
  },

  async cancel(contributionId, cancellationReason) {
    return api.post(
      `/contributions/${contributionId}/cancel`,
      {
        cancellationReason: cancellationReason?.trim() || null,
      },
    )
  },
}

export default contributionService
