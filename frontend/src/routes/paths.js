export const ROUTES = {
  HOME: '/',
  EVENTS: '/events',
  EVENT_DETAIL: (id = ':id') => `/events/${id}`,
  MATCH_VIDEOS: (id = ':matchId') => `/matches/${id}/videos`,
  MEDIA: '/media',
  ABOUT: '/about',

  MEMBERSHIP_REQUEST_HISTORY: '/membership/requests',

  MEMBERSHIP_MEMBERS: '/membership/members',

  FINANCE: '/finance',
  FINANCE_CAMPAIGN_DETAIL: (id = ':campaignId') =>
  `/finance/campaigns/${id}`,
  FINANCE_CONTRIBUTIONS: '/finance/contributions',
  FINANCE_CONTRIBUTION_DETAIL: (id = ':contributionId') =>
  `/finance/contributions/${id}`,

  FINANCE_PAYMENT_CHECKOUT: (id = ':paymentId') =>
    `/finance/payments/${id}/checkout`,

  FINANCE_PAYMENT_SUCCESS: '/finance/payments/success',
  FINANCE_PAYMENT_ERROR: '/finance/payments/error',
  FINANCE_PAYMENT_CANCEL: '/finance/payments/cancel',

  MANAGER_FINANCE: '/manager/finance',
  MANAGER_FINANCE_CAMPAIGN_DETAIL: (id = ':campaignId') =>
  `/manager/finance/campaigns/${id}`,
  
  MANAGER: '/manager',
  MANAGER_DASHBOARD: '/manager/dashboard',
  MANAGER_MEMBERSHIP_REQUESTS: '/manager/membership-requests',
  MANAGER_MEMBERS: '/manager/members',
  MANAGER_MEMBER_HISTORY: '/manager/member-history',
  MANAGER_EVENTS: '/manager/events',
  MANAGER_EVENT_DETAIL: (id = ':eventId') =>
  `/manager/events/${id}`,
  MANAGER_MEDIA: '/manager/media',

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