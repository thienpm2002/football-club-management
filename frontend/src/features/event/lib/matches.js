export const MATCH_STATUS = {
  scheduled: {
    label: 'Sắp diễn ra',
    className: 'bg-blue-100 text-blue-700',
  },
  ongoing: {
    label: 'Đang diễn ra',
    className: 'bg-amber-100 text-amber-800',
  },
  completed: {
    label: 'Đã kết thúc',
    className: 'bg-green-100 text-green-700',
  },
  cancelled: {
    label: 'Đã hủy',
    className: 'bg-red-100 text-red-700',
  },
}

export const MATCH_STATUS_FILTERS = [
  { value: 'ALL', label: 'Tất cả' },
  { value: 'SCHEDULED', label: 'Sắp diễn ra' },
  { value: 'ONGOING', label: 'Đang diễn ra' },
  { value: 'COMPLETED', label: 'Đã kết thúc' },
  { value: 'CANCELLED', label: 'Đã hủy' },
]

export const MATCH_PAGE_SIZE = 6

export function mapMatchResponse(match) {
  if (!match) return null

  let status = String(match.status ?? '').toLowerCase()
  if (status === 'scheduled' && Date.parse(match.startAt) <= Date.now()) {
    status = 'ongoing'
  }

  return {
    ...match,
    teamAName: match.teamAName ?? '',
    teamBName: match.teamBName ?? '',
    teamAScore: match.teamAScore ?? null,
    teamBScore: match.teamBScore ?? null,
    status,
    location: match.location || 'Chưa cập nhật địa điểm',
    score:
      match.teamAScore != null && match.teamBScore != null
        ? { teamA: match.teamAScore, teamB: match.teamBScore }
        : null,
  }
}
