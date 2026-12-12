import userService from '@/features/user/services/user.service'
import useAuthStore from '@/features/auth/stores/auth.store'

function useChangePassword() {
  async function changePassword(payload) {
    await userService.changePassword(payload)

    // Backend đã đổi mật khẩu và thu hồi session.
    // Xóa auth state phía frontend để yêu cầu đăng nhập lại.
    useAuthStore.getState().clearAuth()
  }

  return { changePassword }
}

export default useChangePassword
