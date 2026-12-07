export { cn } from 'cn'

// Chuẩn hóa văn bản để tìm kiếm không phân biệt dấu tiếng Việt.
export function normalizeText(value = '') {
  return String(value)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim()
}

const shortDateFormatter = new Intl.DateTimeFormat('vi-VN', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
})

// "21/11/2026"
export function formatShortDate(iso) {
  const date = new Date(iso)

  if (Number.isNaN(date.getTime())) return '—'

  return shortDateFormatter.format(date)
}

const relativeFormatter = new Intl.RelativeTimeFormat('vi', {
  numeric: 'always',
})

// "2 giờ trước", "3 ngày trước"; quá 30 ngày thì hiện ngày.
export function formatRelativeTime(iso, now = Date.now()) {
  const date = new Date(iso)

  if (Number.isNaN(date.getTime())) return ''

  const seconds = Math.round((date.getTime() - now) / 1000)
  const abs = Math.abs(seconds)

  if (abs < 60) return 'Vừa xong'

  if (abs < 3600) {
    return relativeFormatter.format(Math.round(seconds / 60), 'minute')
  }

  if (abs < 86400) {
    return relativeFormatter.format(Math.round(seconds / 3600), 'hour')
  }

  if (abs < 86400 * 30) {
    return relativeFormatter.format(Math.round(seconds / 86400), 'day')
  }

  return formatShortDate(iso)
}

const timeFormatter = new Intl.DateTimeFormat('vi-VN', {
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
})

// "19:30"
export function formatEventTime(iso) {
  const date = new Date(iso)

  if (Number.isNaN(date.getTime())) return '—'

  return timeFormatter.format(date)
}