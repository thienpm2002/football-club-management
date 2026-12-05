import api from '@/api/axios'

const authService = {
  // Register
  async register(payload) {
    return await api.post('/auth/register', payload)
  },

  // Verify email
  async verifyEmail(token) {
    return await api.post('/auth/verify-email', { token })
  },

  // Resend verification email
  async resendVerificationEmail(email) {
    return await api.post('/auth/resend-verification', { email })
  },

  // Login
  async login(payload) {
    return await api.post('/auth/login', payload)
  },

  // Logout current session
  async logout() {
    return await api.post('/auth/logout')
  },

  // Logout all sessions
  async logoutAll() {
    return await api.post('/auth/logout-all')
  },

  // Forgot password
  async forgotPassword(email) {
    return await api.post('/auth/forgot-password', { email })
  },

  // Reset password
  async resetPassword({ token, password }) {
    return await api.post('/auth/reset-password', {
      token,
      newPassword: password,
    })
  },
}

export default authService