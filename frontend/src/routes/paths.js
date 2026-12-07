export const ROUTES = {
  HOME: '/',
  EVENTS: '/events',
  EVENT_DETAIL: (id = ':id') => `/events/${id}`,
  MEDIA: '/media',
  ABOUT: '/about',

  ACCOUNT: '/account',
  ACCOUNT_SECURITY: '/account?tab=security',

  ADMIN: '/admin',
  ADMIN_DASHBOARD: '/admin/dashboard',
  ADMIN_USERS: '/admin/users',
  ADMIN_AUDIT_LOGS: '/admin/audit-logs',
  // ADMIN_MONITORING: '/admin/monitoring',

  LOGIN: '/login',
  REGISTER: '/register',
  CHECK_EMAIL: '/check-email',
  VERIFY_EMAIL: '/verify-email',
  FORGOT_PASSWORD: '/forgot-password',
  RESET_PASSWORD: '/reset-password',
}