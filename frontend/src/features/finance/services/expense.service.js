
import api from '@/api/axios'

const BASE_URL = '/expenses'

const expenseService = {
  async list({
    keyword = '',
    fromDate,
    toDate,
    paidById,
    page = 0,
    size = 5,
  } = {}) {
    const response = await api.get(BASE_URL, {
      params: {
        keyword: keyword.trim() || undefined,
        fromDate: fromDate || undefined,
        toDate: toDate || undefined,
        paidById: paidById || undefined,
        page,
        size,
      },
    })

    return {
      items: response.data?.items ?? [],
      pagination: response.data?.pagination ?? null,
    }
  },

  async getDetail(expenseId) {
    const response = await api.get(`${BASE_URL}/${expenseId}`)
    return response.data
  },

  async create(payload) {
    const response = await api.post(BASE_URL, payload)
    return response.data
  },

  async update(expenseId, payload) {
    const response = await api.patch(
      `${BASE_URL}/${expenseId}`,
      payload,
    )
    return response.data
  },

  async createEvidenceUploadTicket(expenseId, file) {
    const response = await api.post(
      `${BASE_URL}/${expenseId}/evidence/upload-tickets`,
      {
        contentType: file.type,
        sizeBytes: file.size,
      },
    )

    return response.data
  },

  async addEvidence(expenseId, key) {
    const response = await api.post(
      `${BASE_URL}/${expenseId}/evidence`,
      { key },
    )

    return response.data
  },

  async removeEvidence(expenseId, evidenceId) {
    await api.delete(
      `${BASE_URL}/${expenseId}/evidence/${evidenceId}`,
    )
  },
}

export default expenseService
