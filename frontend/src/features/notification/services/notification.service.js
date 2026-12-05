import { MOCK_NOTIFICATIONS } from '@/features/notification/lib/mockNotifications'

const wait = (ms = 300) => new Promise((resolve) => setTimeout(resolve, ms))

// Mock: nhớ trạng thái đã đọc trong bộ nhớ. Khi có API thì bỏ biến này.
const readIds = new Set(MOCK_NOTIFICATIONS.filter((item) => item.read).map((item) => item.id))

const notificationService = {
  // TODO: const res = await api.get('/notifications'); return res.data
  async list() {
    await wait()
    return MOCK_NOTIFICATIONS.map((item) => ({ ...item, read: readIds.has(item.id) }))
  },

  // TODO: await api.patch(`/notifications/${id}/read`)
  async markAsRead(id) {
    await wait(100)
    readIds.add(id)
  },

  // TODO: await api.patch('/notifications/read-all')
  async markAllAsRead() {
    await wait(100)
    MOCK_NOTIFICATIONS.forEach((item) => readIds.add(item.id))
  },
}

export default notificationService