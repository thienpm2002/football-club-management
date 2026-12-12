import { useNavigate } from 'react-router-dom'

import authService from '@/features/auth/services/auth.service'
import useAuthStore from '@/features/auth/stores/auth.store'
import { ROUTES } from '@/routes/paths'
import { toast } from '@/shared/stores/toast.store'

function useLogout() {
  const navigate = useNavigate()

  return async function logout({
    to = ROUTES.HOME,
    message,
  } = {}) {
    try {
      await authService.logout()
    } catch (error) {
      console.error(error)
    } finally {
      useAuthStore.getState().clearAuth()
      navigate(to, { replace: true })

      if (message) {
        toast.success('Thông báo', message)
      }
    }
  }
}

export default useLogout