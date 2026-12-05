import { Navigate, Outlet, useLocation } from 'react-router-dom'
import useAuthStore from '@/features/auth/stores/auth.store'
import { ROUTES } from './paths'

// Dành cho trang cần đăng nhập. allowedRoles (tuỳ chọn): ['ADMIN'] ...
// Tên field role phụ thuộc backend của bạn (user.role?) - chỉnh lại nếu khác.
function ProtectedRoute({ allowedRoles }) {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)
  const role = useAuthStore((state) => state.user?.role)
  const location = useLocation()

  if (!isAuthenticated) {
    return <Navigate to={ROUTES.LOGIN} replace state={{ from: location }} />
  }
  if (allowedRoles && !allowedRoles.includes(role)) {
    return <Navigate to={ROUTES.HOME} replace />
  }
  return <Outlet />
}

export default ProtectedRoute