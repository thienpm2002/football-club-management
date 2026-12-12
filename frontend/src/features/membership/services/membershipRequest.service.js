import api from '@/api/axios'

const membershipRequestService = {
  async getMyRequests({ page = 0, size = 10 } = {}) {
    return api.get('/membership-requests/me', {
      params: { page, size },
    })
  },

  async create(payload) {
    return api.post('/membership-requests', payload)
  },

  async cancel() {
    return api.delete('/membership-requests/me')
  },
}

export default membershipRequestService