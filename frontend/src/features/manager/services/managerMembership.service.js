import api from '@/api/axios'

const managerMembershipService = {
  // Thống kê thành viên.
  async getSummary() {
    const response = await api.get('/memberships/manager/summary')
    return response.data
  },

  // Danh sách thành viên đang hoạt động.
  async list({
    keyword = '',
    page = 1,
    size = 10,
  } = {}) {
    const response = await api.get('/memberships/manager', {
      params: {
        keyword: keyword.trim() || undefined,
        page: page - 1,
        size,
      },
    })

    const result = response.data

    return {
      items: result.items ?? [],
      pagination: result.pagination,
    }
  },

  // Thống kê lịch sử thành viên.
  async getHistorySummary() {
    const response = await api.get('/memberships/history/summary')
    return response.data
  },

  // Danh sách thành viên đã rời CLB.
  async listHistory({
    keyword = '',
    page = 1,
    size = 10,
  } = {}) {
    const response = await api.get('/memberships/history', {
      params: {
        keyword: keyword.trim() || undefined,
        page: page - 1,
        size,
      },
    })

    const result = response.data

    return {
      items: result.items ?? [],
      pagination: result.pagination,
    }
  },

  // Chi tiết thành viên.
  async getDetail(membershipId) {
    const response = await api.get(
      `/memberships/${membershipId}`,
    )

    return response.data
  },

  // Cho thành viên rời CLB.
  async remove(membershipId) {
    await api.patch(
      `/memberships/${membershipId}/remove`,
    )
  },
}

export default managerMembershipService
