import api from '@/api/axios'

const BASE_URL = '/finance/opening-balance'

const openingBalanceService = {
  async getCurrent() {
    const response = await api.get(BASE_URL)

    return response &&
      Object.prototype.hasOwnProperty.call(response, 'data')
      ? response.data
      : response
  },

  async create(payload) {
    const response = await api.post(BASE_URL, payload)

    return response &&
      Object.prototype.hasOwnProperty.call(response, 'data')
      ? response.data
      : response
  },

  async cancel(contributionId, reason) {
    const response = await api.patch(
      `${BASE_URL}/${contributionId}/cancel`,
      { reason },
    )

    return response &&
      Object.prototype.hasOwnProperty.call(response, 'data')
      ? response.data
      : response
  },
}

export default openingBalanceService