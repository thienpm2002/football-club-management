import { Navigate, Outlet } from 'react-router-dom'
import useAuthStore from '@/features/auth/stores/auth.store'
import { ROUTES } from './paths'

// Dành cho khách: đã đăng nhập thì không vào login/register nữa.
function GuestRoute() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)
  return isAuthenticated ? <Navigate to={ROUTES.HOME} replace /> : <Outlet />
}

export default GuestRoute