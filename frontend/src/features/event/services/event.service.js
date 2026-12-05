import { MOCK_EVENTS } from '@/features/event/lib/mockEvents'
import { MOCK_EVENT_DETAILS } from '@/features/event/lib/mockEventDetails'

const MOCK_DELAY_MS = 400

function wait() {
  return new Promise((resolve) => setTimeout(resolve, MOCK_DELAY_MS))
}

const eventService = {
  // TODO: khi có API, thay bằng:
  //   const res = await api.get('/events')
  //   return res.data
  async list() {
    await wait()
    return MOCK_EVENTS
  },

  // Trả về event kèm matches[] và gallery[] (mặc định rỗng).
  // Không có thì ném lỗi với apiError.code = 'EVENT_NOT_FOUND' (khi có API, map từ HTTP 404).
  async getById(id) {
    await wait()

    const event = MOCK_EVENTS.find((item) => String(item.id) === String(id))
    if (!event) {
      throw Object.assign(new Error('Event not found'), { apiError: { code: 'EVENT_NOT_FOUND' } })
    }

    return { matches: [], gallery: [], ...event, ...MOCK_EVENT_DETAILS[event.id] }
  },
}

export default eventService