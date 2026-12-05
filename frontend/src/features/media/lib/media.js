// Hằng số + hàm thuần cho Thư viện ảnh (dùng ở MediaPage và các component media).
import { formatShortDate, normalizeText } from '@/features/event/lib/events'

export const MEDIA_PAGE_SIZE = 6
export const MAX_UPLOAD_MB = 50
export const MAX_UPLOAD_BYTES = MAX_UPLOAD_MB * 1024 * 1024
export const ACCEPTED_UPLOAD_TYPES = ['image/jpeg', 'image/png', 'video/mp4']
export const COMMENT_MAX_LENGTH = 500

export const DEFAULT_MEDIA_TYPE = 'all'
export const DEFAULT_MEDIA_EVENT = 'all'

// Lọc theo loại + sự kiện + từ khóa (không phân biệt dấu), mới nhất lên trước.
// eventTitles: { [eventId]: title } để tìm theo tên sự kiện.
export function filterMedia(items, { type = 'all', eventId = 'all', search = '' } = {}, eventTitles = {}) {
  const query = normalizeText(search.trim())

  return items
    .filter((item) => {
      if (type !== 'all' && item.type !== type) return false
      if (eventId !== 'all' && String(item.eventId) !== String(eventId)) return false
      if (!query) return true

      const haystack = normalizeText(
        [item.title, item.description, item.author?.name, eventTitles[item.eventId]].join(' '),
      )
      return haystack.includes(query)
    })
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
}

export function countByType(items) {
  return {
    all: items.length,
    photo: items.filter((item) => item.type === 'photo').length,
    video: items.filter((item) => item.type === 'video').length,
  }
}

const relativeFormatter = new Intl.RelativeTimeFormat('vi', { numeric: 'always' })

// "2 giờ trước", "3 ngày trước"; quá 30 ngày thì hiện ngày.
export function formatRelativeTime(iso, now = Date.now()) {
  const seconds = Math.round((new Date(iso).getTime() - now) / 1000)
  const abs = Math.abs(seconds)

  if (abs < 60) return 'Vừa xong'
  if (abs < 3600) return relativeFormatter.format(Math.round(seconds / 60), 'minute')
  if (abs < 86400) return relativeFormatter.format(Math.round(seconds / 3600), 'hour')
  if (abs < 86400 * 30) return relativeFormatter.format(Math.round(seconds / 86400), 'day')
  return formatShortDate(iso)
}

export function formatFileSize(bytes) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}