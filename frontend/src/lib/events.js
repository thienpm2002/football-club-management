// Hằng số + hàm thuần cho tính năng Sự kiện & Trận đấu (dùng ở Home, EventsPage, EventDetailPage).

export const EVENT_CATEGORY = {
  match: { label: 'Trận đấu', badgeClass: 'bg-secondary' },
  event: { label: 'Sự kiện', badgeClass: 'bg-tertiary-container' },
}

// group: nhóm dùng cho bộ lọc "Sắp diễn ra" / "Đã diễn ra".
export const EVENT_STATUS = {
  upcoming: { label: 'Sắp diễn ra', group: 'upcoming' },
  ongoing: { label: 'Đang diễn ra', group: 'upcoming' },
  completed: { label: 'Đã diễn ra', group: 'completed' },
  cancelled: { label: 'Đã hủy', group: 'completed' },
}

export const MATCH_STATUS = {
  scheduled: { label: 'Sắp diễn ra', badgeClass: 'bg-secondary-fixed text-on-secondary-fixed-variant' },
  live: { label: 'Đang diễn ra', badgeClass: 'bg-primary text-on-primary' },
  finished: { label: 'Đã kết thúc', badgeClass: 'bg-primary-soft text-primary' },
  cancelled: { label: 'Đã hủy', badgeClass: 'bg-surface-container text-on-surface-variant' },
}

export const CATEGORY_FILTERS = [
  { value: 'all', label: 'Tất cả' },
  { value: 'match', label: 'Trận đấu' },
  { value: 'event', label: 'Sự kiện' },
]

export const TIMING_FILTERS = [
  { value: 'upcoming', label: 'Sắp diễn ra' },
  { value: 'completed', label: 'Đã diễn ra' },
  { value: 'all', label: 'Tất cả' },
]

export const DEFAULT_CATEGORY = 'all'
export const DEFAULT_TIMING = 'upcoming'
export const EVENTS_PAGE_SIZE = 6

export function getStatusGroup(status) {
  return EVENT_STATUS[status]?.group ?? 'upcoming'
}

const dateFormatter = new Intl.DateTimeFormat('vi-VN', {
  weekday: 'long',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
})

const shortDateFormatter = new Intl.DateTimeFormat('vi-VN', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
})

const timeFormatter = new Intl.DateTimeFormat('vi-VN', {
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
})

// "Thứ Bảy, 21/11/2026"
export function formatEventDate(iso) {
  return dateFormatter.format(new Date(iso))
}

// "21/11/2026"
export function formatShortDate(iso) {
  return shortDateFormatter.format(new Date(iso))
}

// "19:30"
export function formatEventTime(iso) {
  return timeFormatter.format(new Date(iso))
}

export function isSameDay(isoA, isoB) {
  return new Date(isoA).toDateString() === new Date(isoB).toDateString()
}

// Giờ của trận: cùng ngày với sự kiện thì chỉ hiện giờ, khác ngày thì hiện thêm ngày.
export function formatMatchTime(matchIso, eventIso) {
  const time = formatEventTime(matchIso)
  return isSameDay(matchIso, eventIso) ? time : `${formatShortDate(matchIso)} • ${time}`
}

// Bỏ dấu tiếng Việt để tìm "ban dem" ra "bán đêm".
export function normalizeText(text = '') {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
}

// Sắp diễn ra: gần nhất lên trước. Đã diễn ra: mới nhất lên trước.
function compareEvents(a, b) {
  const groupA = getStatusGroup(a.status)
  const groupB = getStatusGroup(b.status)
  if (groupA !== groupB) return groupA === 'upcoming' ? -1 : 1

  const diff = new Date(a.startAt) - new Date(b.startAt)
  return groupA === 'upcoming' ? diff : -diff
}

export function filterEvents(events, { category = DEFAULT_CATEGORY, timing = DEFAULT_TIMING, search = '' } = {}) {
  const query = normalizeText(search.trim())

  return events
    .filter((event) => {
      if (category !== 'all' && event.category !== category) return false
      if (timing !== 'all' && getStatusGroup(event.status) !== timing) return false
      if (!query) return true

      const haystack = normalizeText(
        [event.title, event.summary, event.description, event.location, event.tag].join(' '),
      )
      return haystack.includes(query)
    })
    .sort(compareEvents)
}