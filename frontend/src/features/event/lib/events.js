import {
  formatEventTime,
  formatShortDate,
} from '@/shared/lib/utils'

export const EVENT_STATUS = {
  upcoming: {
    label: 'Sắp diễn ra',
    group: 'upcoming',
  },
  ongoing: {
    label: 'Đang diễn ra',
    group: 'upcoming',
  },
  completed: {
    label: 'Đã hoàn thành',
    group: 'completed',
  },
  cancelled: {
    label: 'Đã hủy',
    group: 'completed',
  },
}

export const EVENT_STATUS_FILTERS = [
  { value: 'ALL', label: 'Tất cả' },
  { value: 'UPCOMING', label: 'Sắp diễn ra' },
  { value: 'ONGOING', label: 'Đang diễn ra' },
  { value: 'COMPLETED', label: 'Đã hoàn thành' },
  { value: 'CANCELLED', label: 'Đã hủy' },
]

export const DEFAULT_EVENT_STATUS = 'ALL'
export const EVENTS_PAGE_SIZE = 6

export function getEventDisplayStatus(event, now = Date.now()) {
  const status = String(
    event?.status ?? event?.backendStatus ?? '',
  ).toLowerCase()

  if (status === 'completed' || status === 'cancelled') {
    return status
  }

  // Ưu tiên trạng thái Scheduler đã cập nhật.
  if (status === 'ongoing') {
    return 'ongoing'
  }

  // Fallback khi Scheduler chưa kịp cập nhật.
  // Sự kiện đã bắt đầu sẽ tiếp tục được xem là đang diễn ra
  // cho tới khi backend chuyển sang COMPLETED hoặc CANCELLED.
  const startAt = Date.parse(event?.startAt)

  if (
    status === 'upcoming' &&
    Number.isFinite(startAt) &&
    now >= startAt
  ) {
    return 'ongoing'
  }

  return status || 'upcoming'
}

export function mapEventResponse(event) {
  if (!event) return null

  const status = String(event.status ?? '').toLowerCase()

  return {
    ...event,
    id: event.id,
    name: event.name ?? '',
    title: event.name ?? '',
    status,
    backendStatus: status,
    displayStatus: getEventDisplayStatus({
      ...event,
      status,
    }),
    location: event.location || 'Chưa cập nhật địa điểm',
    description: event.description || '',
    endAt: event.endAt ?? null,
  }
}

const dateFormatter = new Intl.DateTimeFormat('vi-VN', {
  weekday: 'long',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
})

export function formatEventDate(value) {
  if (!value) return 'Chưa cập nhật'

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return 'Chưa cập nhật'
  }

  return dateFormatter.format(date)
}

export function formatEventDateTime(value) {
  if (!value) return 'Chưa xác định'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Chưa xác định'
  return `${formatEventDate(value)} • ${formatEventTime(value)}`
}

export function isSameDay(valueA, valueB) {
  if (!valueA || !valueB) return false

  const dateA = new Date(valueA)
  const dateB = new Date(valueB)

  if (
    Number.isNaN(dateA.getTime()) ||
    Number.isNaN(dateB.getTime())
  ) {
    return false
  }

  return dateA.toDateString() === dateB.toDateString()
}

export function formatMatchTime(matchAt, eventAt) {
  const time = formatEventTime(matchAt)

  return isSameDay(matchAt, eventAt)
    ? time
    : `${formatShortDate(matchAt)} • ${time}`
}

