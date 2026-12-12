import userService from '@/features/user/services/user.service'
import useAuthStore from '@/features/auth/stores/auth.store'

function useUpdateProfile() {
  async function updateProfile(payload) {
    const updatedUser = await userService.updateProfile(payload)

    // Đồng bộ thông tin mới với header, menu tài khoản và các nơi dùng auth store.
    useAuthStore.getState().setUser(updatedUser)

    return updatedUser
  }

  return { updateProfile }
}

export default useUpdateProfile
