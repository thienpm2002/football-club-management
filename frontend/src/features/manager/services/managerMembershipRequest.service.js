import api from '@/api/axios'

const managerMembershipRequestService = {

  // Thống kê yêu cầu tham gia
  async getSummary() {
    const response = await api.get('/membership-requests/summary');
    return response.data
  },

  // Danh sách yêu cầu tham gia.
  async list({
    keyword = '',
    status = 'ALL',
    page = 1,
    size = 10,
  } = {}) {
    const response = await api.get('/membership-requests', {
      params: {
        keyword: keyword.trim() || undefined,
        status: status === 'ALL' ? undefined : status,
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

  // Chi tiết yêu cầu tham gia.
  async getDetail(requestId) {
    const response = await api.get(
      `/membership-requests/${requestId}`,
    )

    return response.data
  },

  // Chấp nhận yêu cầu.
  async approve(requestId) {
    await api.patch(
      `/membership-requests/${requestId}/approve`,
    )
  },

  // Từ chối yêu cầu.
  async reject(requestId, reason) {
    await api.patch(
      `/membership-requests/${requestId}/reject`,
      {
        reason: reason?.trim() || null,
      },
    )
  },
}

export default managerMembershipRequestService