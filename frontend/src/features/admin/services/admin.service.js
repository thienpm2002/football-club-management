import api from '@/api/axios'

const adminService = {
  // Lấy danh sách người dùng
  async list({
    search = '',
    role = 'ALL',
    accountStatus = 'ALL',
    verified = 'ALL',
    page = 1,
    pageSize = 10,
  } = {}) {
    const response = await api.get('/users', {
      params: {
        keyword: search.trim() || undefined,
        role: role === 'ALL' ? undefined : role,
        accountStatus:
          accountStatus === 'ALL' ? undefined : accountStatus,
        emailVerified:
          verified === 'ALL'
            ? undefined
            : verified === 'VERIFIED',
        page: page - 1,
        size: pageSize,
      },
    })

    const result = response.data

    return {
      items: result.items,
      total: result.pagination.totalElements,
      totalPages: result.pagination.totalPages,
      hasNext: result.pagination.hasNext,
      hasPrevious: result.pagination.hasPrevious,
    }
  },

  async getDetailsUser(userId) {
    const response = await api.get(`/users/${userId}`)

    return response.data
  },

  // Thay đổi vai trò người dùng
  async changeRole(userId, role, reason = '') {
    const response = await api.patch(`/users/${userId}/role`, {
      role,
      reason,
    })

    return response.data
  },

  // Thay đổi trạng thái tài khoản
  async changeStatus(userId, { accountStatus, reason = '' }) {
    const response = await api.patch(`/users/${userId}/status`, {
      accountStatus,
      reason,
    })

    return response.data
  },
}

export default adminService
