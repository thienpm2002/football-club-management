import { useCallback, useEffect, useRef, useState } from 'react'

import notificationService from '@/features/notification/services/notification.service'
import { toast } from '@/shared/stores/toast.store'

import { getErrorMessage } from '@/shared/lib/errors/api-error'

const PAGE_SIZE = 10

function unwrapData(response) {
  return response?.data ?? response
}

function normalizeNotification(item) {
  return {
    ...item,
    isRead: item.isRead ?? item.read ?? Boolean(item.readAt),
  }
}

function normalizePage(response) {
  const payload = unwrapData(response) ?? {}

  const rawItems =
    payload.items ??
    payload.content ??
    payload.notifications ??
    []

  const normalizedItems = Array.isArray(rawItems)
    ? rawItems.map(normalizeNotification)
    : []

  const hasNext = Boolean(payload.hasNext)

  let nextCursor =
    payload.nextCursor ??
    payload.cursor ??
    null

  // Hỗ trợ trường hợp backend trả riêng hai trường cursor.
  if (
    !nextCursor &&
    payload.nextCursorCreatedAt &&
    payload.nextCursorId != null
  ) {
    nextCursor = {
      createdAt: payload.nextCursorCreatedAt,
      id: payload.nextCursorId,
    }
  }

  // Nếu backend chỉ trả hasNext, lấy cursor từ phần tử cuối.
  if (!nextCursor && hasNext && normalizedItems.length > 0) {
    const lastItem = normalizedItems[normalizedItems.length - 1]

    nextCursor = {
      createdAt: lastItem.createdAt,
      id: lastItem.id,
    }
  }

  if (nextCursor) {
    nextCursor = {
      createdAt: nextCursor.createdAt ?? nextCursor.cursorCreatedAt,
      id: nextCursor.id ?? nextCursor.cursorId,
    }
  }

  return {
    items: normalizedItems,
    hasNext,
    nextCursor,
  }
}

function normalizeUnreadCount(response) {
  const payload = unwrapData(response)

  if (typeof payload === 'number') {
    return Math.max(0, payload)
  }

  const count = Number(
    payload?.unreadCount ??
    payload?.count ??
    0,
  )

  return Number.isFinite(count) ? Math.max(0, count) : 0
}

function useNotifications() {
  const [items, setItems] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)

  const [isLoading, setIsLoading] = useState(false)
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  const [isMarkingAll, setIsMarkingAll] = useState(false)

  const [error, setError] = useState(null)
  const [hasNext, setHasNext] = useState(false)
  const [nextCursor, setNextCursor] = useState(null)

  const requestIdRef = useRef(0)
  const loadingMoreRef = useRef(false)
  const pendingReadIdsRef = useRef(new Set())
  const unreadCountRequestRef = useRef(0)

  // Đồng bộ tổng số thông báo chưa đọc.
  const refreshUnreadCount = useCallback(async () => {
    const requestId = ++unreadCountRequestRef.current

    try {
      const response = await notificationService.getUnreadCount()

      // Chỉ request mới nhất được cập nhật state.
      if (requestId !== unreadCountRequestRef.current) {
        return
      }

      setUnreadCount(normalizeUnreadCount(response))
    } catch {
      // Không hiển thị toast khi tải badge thất bại.
      // Danh sách thông báo vẫn có thể hoạt động độc lập.
    }
  }, [])

  useEffect(() => {
    let active = true

    const requestId = ++unreadCountRequestRef.current

    async function loadInitialUnreadCount() {
      try {
        const response =
          await notificationService.getUnreadCount()

        if (
          active &&
          requestId === unreadCountRequestRef.current
        ) {
          setUnreadCount(normalizeUnreadCount(response))
        }
      } catch {
        // Badge có thể tiếp tục hoạt động độc lập
        // với danh sách thông báo.
      }
    }

    loadInitialUnreadCount()

    return () => {
      active = false
    }
  }, [])

  // Đồng bộ số thông báo chưa đọc khi người dùng quay lại tab.
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        refreshUnreadCount()
      }
    }

    document.addEventListener('visibilitychange', handleVisibilityChange)

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
  }, [refreshUnreadCount])

  // Tải lại trang đầu mỗi khi người dùng mở popup.
  const loadFirstPage = useCallback(async () => {
    const requestId = ++requestIdRef.current

    // Hủy hiệu lực logic của request tải trang cũ.
    // Request cũ vẫn có thể hoàn tất nhưng không được cập nhật state.
    loadingMoreRef.current = false
    setIsLoadingMore(false)

    setIsLoading(true)
    setError(null)
    setItems([])
    setHasNext(false)
    setNextCursor(null)

    refreshUnreadCount()

    try {
      const response = await notificationService.list({
        size: PAGE_SIZE,
      })

      // Bỏ qua kết quả của request cũ nếu có lần tải mới hơn.
      if (requestId !== requestIdRef.current) return

      const page = normalizePage(response)

      setItems(page.items)
      setHasNext(page.hasNext)
      setNextCursor(page.nextCursor)
    } catch (err) {
      if (requestId !== requestIdRef.current) return

      setError(err)
      setItems([])
      setHasNext(false)
      setNextCursor(null)
    } finally {
      if (requestId === requestIdRef.current) {
        setIsLoading(false)
      }
    }
  }, [refreshUnreadCount])

  // Tải trang tiếp theo bằng cursor.
  const loadMore = useCallback(async () => {
    if (
      !hasNext ||
      !nextCursor?.createdAt ||
      nextCursor.id == null ||
      loadingMoreRef.current
    ) {
      return
    }

    // Ghi nhận phiên tải danh sách hiện tại.
    const requestId = requestIdRef.current

    loadingMoreRef.current = true
    setIsLoadingMore(true)

    try {
      const response = await notificationService.list({
        size: PAGE_SIZE,
        cursor: nextCursor,
      })

      // Người dùng đã tải lại trang đầu hoặc mở lại popup.
      // Không cho request cũ cập nhật danh sách mới.
      if (requestId !== requestIdRef.current) return

      const page = normalizePage(response)

      setItems((current) => {
        const existingIds = new Set(
          current.map((item) => String(item.id)),
        )

        const newItems = page.items.filter(
          (item) => !existingIds.has(String(item.id)),
        )

        return [...current, ...newItems]
      })

      setHasNext(page.hasNext)
      setNextCursor(page.nextCursor)
    } catch (err) {
      // Không hiển thị lỗi từ request thuộc phiên cũ.
      if (requestId !== requestIdRef.current) return

      toast.error(
        'Không thể tải thêm thông báo',
        getErrorMessage(err, 'Vui lòng thử lại sau.'),
      )
    } finally {
      // Không để request cũ giải phóng trạng thái loading
      // của request mới.
      if (requestId === requestIdRef.current) {
        loadingMoreRef.current = false
        setIsLoadingMore(false)
      }
    }
  }, [hasNext, nextCursor])

  // Đánh dấu một thông báo đã đọc.
  const markAsRead = useCallback(async (notificationId) => {
    const idKey = String(notificationId)

    if (pendingReadIdsRef.current.has(idKey)) return

    const target = items.find(
      (item) => String(item.id) === idKey,
    )

    if (!target || target.isRead) return

    pendingReadIdsRef.current.add(idKey)

    // Optimistic update.
    setItems((current) =>
      current.map((item) =>
        String(item.id) === idKey
          ? { ...item, isRead: true }
          : item,
      ),
    )

    setUnreadCount((current) => Math.max(0, current - 1))

    try {
      await notificationService.markAsRead(notificationId)
    } catch (err) {
      // Khôi phục trạng thái nếu API thất bại.
      setItems((current) =>
        current.map((item) =>
          String(item.id) === idKey
            ? { ...item, isRead: false }
            : item,
        ),
      )

      await refreshUnreadCount()

      toast.error(
        'Không thể đánh dấu đã đọc',
        getErrorMessage(err, 'Vui lòng thử lại sau.')
      )
    } finally {
      pendingReadIdsRef.current.delete(idKey)
    }
  }, [items, refreshUnreadCount])

  // Đánh dấu tất cả thông báo đã đọc.
  const markAllAsRead = useCallback(async () => {
    if (unreadCount === 0 || isMarkingAll) return

    setIsMarkingAll(true)

    // Optimistic update toàn bộ danh sách đang hiển thị.
    setItems((current) =>
      current.map((item) => ({ ...item, isRead: true })),
    )

    setUnreadCount(0)

    try {
      await notificationService.markAllAsRead()
    } catch (err) {
      // Đồng bộ lại số lượng thực tế nếu thao tác thất bại.
      await refreshUnreadCount()

      toast.error(
        'Không thể đánh dấu tất cả đã đọc',
        getErrorMessage(err, 'Vui lòng thử lại sau.')
      )

      // Tải lại danh sách để lấy trạng thái chính xác từ server.
      await loadFirstPage()
    } finally {
      setIsMarkingAll(false)
    }
  }, [
    unreadCount,
    isMarkingAll,
    refreshUnreadCount,
    loadFirstPage,
  ])

  return {
    items,
    unreadCount,
    isLoading,
    isLoadingMore,
    isMarkingAll,
    error,
    hasNext,
    loadFirstPage,
    loadMore,
    markAsRead,
    markAllAsRead,
  }
}

export default useNotifications
