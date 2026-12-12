import api from '@/api/axios'

const membershipService = {
  async getMembers({ keyword = '', page = 0, size = 12 } = {}) {
    return api.get('/memberships/members', {
      params: {
        keyword: keyword.trim() || undefined,
        page,
        size,
      },
    })
  },

  async leave() {
    return api.patch('/memberships/me/leave')
  },
}

export default membershipService