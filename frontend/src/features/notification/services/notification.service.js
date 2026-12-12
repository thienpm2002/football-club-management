import api from '@/api/axios'

function unwrapData(response) {
  return response?.data ?? response
}

const notificationService = {
  // Lấy danh sách thông báo theo cursor.
  async list({ size = 10, cursor = null } = {}) {
    const params = { size }

    if (cursor) {
      params.cursorCreatedAt = cursor.createdAt
      params.cursorId = cursor.id
    }

    const response = await api.get('/notifications', { params })

    return unwrapData(response)
  },

  // Lấy tổng số thông báo chưa đọc của người dùng hiện tại.
  async getUnreadCount() {
    const response = await api.get('/notifications/unread-count')

    return unwrapData(response)
  },

  // Đánh dấu một thông báo đã đọc.
  async markAsRead(notificationId) {
    const response = await api.patch(
      `/notifications/${notificationId}/read`,
    )

    return unwrapData(response)
  },

  // Đánh dấu tất cả thông báo đã đọc.
  async markAllAsRead() {
    const response = await api.patch('/notifications/read-all')

    return unwrapData(response)
  },
}

export default notificationService
