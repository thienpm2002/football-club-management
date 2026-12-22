import api from '@/api/axios'

const financeSummaryService = {
  async getSummary() {
    const response = await api.get('/finance/summary')

    return response &&
      Object.prototype.hasOwnProperty.call(response, 'data')
      ? response.data
      : response
  },
}

export default financeSummaryService