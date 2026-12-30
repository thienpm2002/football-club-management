import api from '@/api/axios'
import { uploadByTicket } from '@/features/user/lib/storageUpload'
import {
  getMediaKind,
  mapMediaResponse,
} from '@/features/media/lib/media'

const BASE_URL = '/media'

function unwrap(response) {
  return response?.data ?? response
}

function normalizePage(response, mapper) {
  const payload = unwrap(response)

  return {
    items: Array.isArray(payload?.items) ? payload.items.map(mapper) : [],
    pagination: payload?.pagination ?? null,
  }
}

function cursorParams(size, cursor) {
  return { size, cursorCreatedAt: cursor?.createdAt, cursorId: cursor?.id }
}

function buildListParams({
  keyword = '',
  mediaType,
  eventId,
  matchId,
  hasMatch,
  visibility,
  moderationStatus,
  uploadStatus,
  page = 0,
  size = 9,
  sortBy = 'createdAt',
  sortDirection = 'DESC',
}) {
  return {
    keyword: keyword.trim() || undefined,
    mediaType: mediaType || undefined,
    eventId: eventId || undefined,
    matchId: matchId || undefined,
    hasMatch,
    visibility: visibility || undefined,
    moderationStatus: moderationStatus || undefined,
    uploadStatus: uploadStatus || undefined,
    page,
    size,
    sortBy,
    sortDirection,
  }
}

const mediaService = {
  // Công khai (có đăng nhập thì thành viên/manager thấy thêm media PRIVATE).
  async list(params = {}) {
    const response = await api.get(BASE_URL, { params: buildListParams(params) })
    return normalizePage(response, mapMediaResponse)
  },

  // Manager: thấy cả media đã ẩn.
  async listManaged(params = {}) {
    const response = await api.get(`${BASE_URL}/manager`, { params: buildListParams(params) })
    return normalizePage(response, mapMediaResponse)
  },

  async upload({ file, title, description, visibility, eventId, matchId }) {
    // 1. xin ticket
    const response = await api.post(`${BASE_URL}/upload-url`, {
      mediaType: getMediaKind(file),
      contentType: file.type,
      sizeBytes: file.size,
      title: title.trim(),
      description: description?.trim() || undefined,
      visibility,
      eventId: eventId ? Number(eventId) : undefined,
      matchId: matchId ? Number(matchId) : undefined,
    })
    const { mediaId, ticket } = unwrap(response)

    // 2. upload thẳng lên kho lưu trữ
    try {
      await uploadByTicket(ticket, file)
    } catch {
      // getErrorMessage đọc apiError.message trước khi kết luận "mất kết nối"
      throw Object.assign(new Error('Upload thất bại'), {
        apiError: { message: 'Không thể tải tệp lên kho lưu trữ. Vui lòng thử lại.' },
      })
    }

    // 3. báo backend xác nhận
    const completed = await api.post(`${BASE_URL}/${mediaId}/complete`)
    return mapMediaResponse(unwrap(completed))
  },

  async update(mediaId, payload) {
    const response = await api.patch(`${BASE_URL}/${mediaId}`, payload)
    return mapMediaResponse(unwrap(response))
  },

  async remove(mediaId) {
    await api.delete(`${BASE_URL}/${mediaId}`)
  },

  async hide(mediaId, reason) {
    await api.post(`${BASE_URL}/${mediaId}/hide`, { reason: reason || undefined })
  },

  async restore(mediaId, reason) {
    await api.post(`${BASE_URL}/${mediaId}/restore`, { reason: reason || undefined })
  },

  // Ảnh lớn ở trang chủ. Chưa chọn thì data = null -> trả null để dùng ảnh mặc định.
  async getHomeHero() {
    const response = await api.get(`${BASE_URL}/home-hero`)
    return response?.data ?? null
  },

  async setHomeHero(mediaId) {
    const response = await api.post(`${BASE_URL}/${mediaId}/home-hero`)
    return mapMediaResponse(unwrap(response))
  },

  async unsetHomeHero(mediaId) {
    const response = await api.delete(`${BASE_URL}/${mediaId}/home-hero`)
    return mapMediaResponse(unwrap(response))
  },

  async getById(mediaId) {
    const response = await api.get(`${BASE_URL}/${mediaId}`)
    return mapMediaResponse(unwrap(response))
  },

  // ---- Bình luận (phân trang theo cursor) ----
  async listComments(mediaId, { size, cursor } = {}) {
    const response = await api.get(`${BASE_URL}/${mediaId}/comments`, {
      params: cursorParams(size, cursor),
    })
    return unwrap(response)
  },

  async listReplies(commentId, { size, cursor } = {}) {
    const response = await api.get(`/comments/${commentId}/replies`, {
      params: cursorParams(size, cursor),
    })
    return unwrap(response)
  },

  async getComment(commentId) {
    const response = await api.get(`/comments/${commentId}`)
    return unwrap(response)
  },

  async addComment(mediaId, { content, parentCommentId }) {
    const response = await api.post(`${BASE_URL}/${mediaId}/comments`, { content, parentCommentId })
    return unwrap(response)
  },

  async removeComment(commentId) {
    await api.delete(`/comments/${commentId}`)
  },

  async hideComment(commentId) {
    await api.post(`/comments/${commentId}/hide`)
  },

  async restoreComment(commentId) {
    await api.post(`/comments/${commentId}/restore`)
  },
}

export default mediaService