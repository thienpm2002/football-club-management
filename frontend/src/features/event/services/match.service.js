import api from '@/api/axios'

import {
  mapMatchResponse,
} from '@/features/event/lib/matches'

function normalizePage(response) {
  const payload = response?.data ?? response

  return {
    items: Array.isArray(payload?.items)
      ? payload.items.map(mapMatchResponse)
      : [],

    pagination: payload?.pagination ?? null,
  }
}

const matchService = {
  async getEventMatches(
    eventId,
    {
      keyword = '',
      status,
      page = 0,
      size = 6,
      sortBy = 'startAt',
      sortDirection = 'ASC',
    } = {},
  ) {
    const response = await api.get(
      `/events/${eventId}/matches`,
      {
        params: {
          keyword: keyword.trim() || undefined,
          status: status || undefined,
          page,
          size,
          sortBy,
          sortDirection,
        },
      },
    )

    return normalizePage(response)
  },

  async getById(matchId) {
    const response = await api.get(
      `/matches/${matchId}`,
    )

    const payload = response?.data ?? response

    return mapMatchResponse(payload)
  },
}

export default matchService
