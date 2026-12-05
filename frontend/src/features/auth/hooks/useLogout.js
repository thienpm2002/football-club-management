import { useNavigate } from 'react-router-dom'
import authService from '@/features/auth/services/auth.service'
import useAuthStore from '@/features/auth/stores/auth.store'
import { ROUTES } from '@/routes/paths'

function useLogout() {
  const navigate = useNavigate()

  return async function logout() {
    try {
      await authService.logout()
    } catch (error) {
      console.error(error)
    } finally {
      useAuthStore.getState().clearAuth()
      navigate(ROUTES.HOME)
    }
  }
}

export default useLogout