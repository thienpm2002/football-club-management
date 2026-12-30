import api from '@/api/axios'

import { mapEventResponse } from '@/features/event/lib/events'

const BASE_URL = '/events'

function normalizePage(response) {
  const payload = response?.data ?? response

  return {
    items: Array.isArray(payload?.items)
      ? payload.items.map(mapEventResponse)
      : [],
    pagination: payload?.pagination ?? null,
  }
}

const eventService = {
  async list({
    keyword = '',
    status,
    fromDate,
    toDate,
    page = 0,
    size = 6,
    sortBy = 'startAt',
    sortDirection = 'DESC',
  } = {}) {
    const response = await api.get(BASE_URL, {
      params: {
        keyword: keyword.trim() || undefined,
        status: status || undefined,
        fromDate: fromDate || undefined,
        toDate: toDate || undefined,
        page,
        size,
        sortBy,
        sortDirection,
      },
    })

    return normalizePage(response)
  },

  async getById(eventId) {
    const response = await api.get(`${BASE_URL}/${eventId}`)
    return mapEventResponse(response?.data ?? response)
  },

}

export default eventService
