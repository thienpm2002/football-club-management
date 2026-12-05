import { useEffect, useState } from 'react'
import notificationService from '@/features/notification/services/notification.service'

// Trả về { items, unreadCount, isLoading, markAsRead, markAllAsRead }.
// Cập nhật "đã đọc" ngay trên giao diện (không chờ server); lỗi mạng thì bỏ qua, lần tải sau sẽ đồng bộ lại.
// TODO: khi có API realtime (SSE/WebSocket) hoặc polling thì thêm ở đây.
function useNotifications() {
  const [state, setState] = useState({ items: [], isLoading: true })

  useEffect(() => {
    let cancelled = false

    notificationService
      .list()
      .then((items) => {
        if (!cancelled) setState({ items, isLoading: false })
      })
      .catch(() => {
        if (!cancelled) setState({ items: [], isLoading: false })
      })

    return () => {
      cancelled = true
    }
  }, [])

  const unreadCount = state.items.filter((item) => !item.read).length

  function markAsRead(id) {
    setState((current) => ({
      ...current,
      items: current.items.map((item) => (item.id === id ? { ...item, read: true } : item)),
    }))
    notificationService.markAsRead(id).catch(() => {})
  }

  function markAllAsRead() {
    setState((current) => ({
      ...current,
      items: current.items.map((item) => ({ ...item, read: true })),
    }))
    notificationService.markAllAsRead().catch(() => {})
  }

  return { ...state, unreadCount, markAsRead, markAllAsRead }
}

export default useNotifications