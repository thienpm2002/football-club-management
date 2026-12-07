import api from '@/api/axios'

const adminDashboardService = {
  async getSummary() {
    const response = await api.get('/admin/dashboard/summary')
    return response.data
  },
}

export default adminDashboardService
