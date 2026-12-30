import api from '@/api/axios'

const EVENT_URL = '/events'
const MATCH_URL = '/matches'

function requireId(id, name) {
  if (
    id === undefined ||
    id === null ||
    id === '' ||
    !Number.isInteger(Number(id)) ||
    Number(id) <= 0
  ) {
    throw new Error(`${name} không hợp lệ.`)
  }

  return id
}

const managerEventService = {
  async createEvent(payload) {
    const response = await api.post(EVENT_URL, payload)
    return response?.data ?? response
  },

  async updateEvent(eventId, payload) {
    requireId(eventId, 'Event ID')

    const response = await api.patch(
      `${EVENT_URL}/${eventId}`,
      payload,
    )

    return response?.data ?? response
  },

  async cancelEvent(eventId, reason) {
    requireId(eventId, 'Event ID')

    const response = await api.post(
      `${EVENT_URL}/${eventId}/cancel`,
      {
        reason: reason?.trim() || undefined,
      },
    )

    return response?.data ?? response
  },

  async completeEvent(eventId) {
    requireId(eventId, 'Event ID')

    const response = await api.post(
      `${EVENT_URL}/${eventId}/complete`,
    )

    return response?.data ?? response
  },

  async setEventCover(eventId, mediaId) {
    requireId(eventId, 'Event ID')
    requireId(mediaId, 'Media ID')

    const response = await api.put(`${EVENT_URL}/${eventId}/cover`, { mediaId })

    return response?.data ?? response
  },

  async clearEventCover(eventId) {
    requireId(eventId, 'Event ID')

    const response = await api.delete(`${EVENT_URL}/${eventId}/cover`)

    return response?.data ?? response
  },

  async createMatch(eventId, payload) {
    requireId(eventId, 'Event ID')

    const response = await api.post(
      `${EVENT_URL}/${eventId}/matches`,
      payload,
    )

    return response?.data ?? response
  },

  async updateMatch(matchId, payload) {
    requireId(matchId, 'Match ID')

    const response = await api.patch(
      `${MATCH_URL}/${matchId}`,
      payload,
    )

    return response?.data ?? response
  },

  async updateMatchResult(matchId, payload) {
    requireId(matchId, 'Match ID')

    const response = await api.patch(
      `${MATCH_URL}/${matchId}/result`,
      payload,
    )

    return response?.data ?? response
  },

  async cancelMatch(matchId, reason) {
    requireId(matchId, 'Match ID')

    const response = await api.post(
      `${MATCH_URL}/${matchId}/cancel`,
      {
        reason: reason?.trim() || undefined,
      },
    )

    return response?.data ?? response
  },
}

export default managerEventService
