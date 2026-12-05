import { MOCK_MEDIA } from '@/features/media/lib/mockMedia'

const wait = (ms = 400) => new Promise((resolve) => setTimeout(resolve, ms))

// Mock: giữ ảnh vừa tải lên trong bộ nhớ để danh sách hiện ra ngay. Khi có API thì bỏ biến này.
let uploaded = []

const mediaService = {
  // TODO: const res = await api.get('/media'); return res.data
  async list() {
    await wait()
    return [...uploaded, ...MOCK_MEDIA]
  },

  // TODO: await api.post(`/media/${mediaId}/comments`, { content }) - tác giả lấy từ access token ở server.
  async addComment(mediaId, { content, authorName }) {
    await wait(300)
    return {
      id: `c-${Date.now()}`,
      author: { name: authorName },
      content,
      createdAt: new Date().toISOString(),
    }
  },

  // TODO: gửi multipart/form-data:  const body = new FormData(); body.append('file', file) ...
  //       const res = await api.post('/media', body); return res.data
  async upload({ file, title, eventId, description, authorName }) {
    await wait(600)

    const isVideo = file.type.startsWith('video/')
    const url = URL.createObjectURL(file)

    const item = {
      id: `u-${Date.now()}`,
      type: isVideo ? 'video' : 'photo',
      title,
      description: description ?? '',
      image: isVideo ? null : url,
      videoUrl: isVideo ? url : null,
      duration: null,
      eventId: eventId ? Number(eventId) : null,
      author: { name: authorName },
      createdAt: new Date().toISOString(),
      comments: [],
    }

    uploaded = [item, ...uploaded]
    return item
  },
}

export default mediaService