import { Navigate, Outlet, useLocation } from 'react-router-dom'

import useAuthStore from '@/features/auth/stores/auth.store'
import { ROUTES } from './paths'

function ProtectedRoute({
  allowedRoles,
  requireActiveMembership = false,
}) {
  const isAuthenticated = useAuthStore(
    (state) => state.isAuthenticated,
  )
  const role = useAuthStore((state) => state.user?.role)
  const membershipStatus = useAuthStore(
    (state) => state.user?.membershipStatus,
  )

  const location = useLocation()

  if (!isAuthenticated) {
    return (
      <Navigate
        to={ROUTES.LOGIN}
        replace
        state={{ from: location }}
      />
    )
  }

  if (allowedRoles && !allowedRoles.includes(role)) {
    return <Navigate to={ROUTES.HOME} replace />
  }

  if (
    requireActiveMembership &&
    membershipStatus !== 'ACTIVE'
  ) {
    return (
      <Navigate
        to={ROUTES.MEMBERSHIP_REQUEST_HISTORY}
        replace
      />
    )
  }

  return <Outlet />
}

export default ProtectedRoute