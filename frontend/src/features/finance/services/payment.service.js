import api from '@/api/axios'

const paymentService = {
  async getPayments(contributionId, {
    page = 0,
    size = 10,
  } = {}) {
    return api.get(
      `/contributions/${contributionId}/payment-attempts`,
      {
        params: { page, size },
      },
    )
  },

  async createPayment(contributionId, paymentMethod) {
    return api.post(
      `/contributions/${contributionId}/payment-attempts`,
      { paymentMethod },
    )
  },

  async getPaymentDetail(paymentId) {
    return api.get(`/payments/${paymentId}`)
  },

  async retryPayment(paymentId) {
    return api.post(`/payments/${paymentId}/retry`)
  },

  async cancelPayment(paymentId) {
    return api.post(`/payments/${paymentId}/cancel`)
  },

  async confirmCash(paymentId) {
    return api.post(`/payments/${paymentId}/confirm-cash`)
  },
}

export default paymentService
