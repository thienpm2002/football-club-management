import { createBrowserRouter, Navigate } from 'react-router-dom'

import GuestRoute from '@/routes/GuestRoute'
import { ROUTES } from '@/routes/paths'
import ProtectedRoute from '@/routes/ProtectedRoute'

import AuthLayout from '@/features/auth/layouts/AuthLayout'
import LoginPage from '@/features/auth/pages/LoginPage'
import RegisterPage from '@/features/auth/pages/RegisterPage'
import CheckEmailPage from '@/features/auth/pages/CheckEmailPage'
import VerifyEmailPage from '@/features/auth/pages/VerifyEmailPage'
import ForgotPasswordPage from '@/features/auth/pages/ForgotPasswordPage'
import ResetPasswordPage from '@/features/auth/pages/ResetPasswordPage'

import PublicLayout from '@/shared/layouts/PublicLayout'

import HomePage from '@/features/home/pages/HomePage'

import EventsPage from '@/features/event/pages/EventsPage'
import EventDetailPage from '@/features/event/pages/EventDetailPage'

import MediaPage from '@/features/media/pages/MediaPage'

import AccountPage from '@/features/user/pages/AccountPage'

import AdminLayout from '@/features/admin/layouts/AdminLayout'
import DashboardPage from '@/features/admin/pages/DashboardPage'
import UsersPage from '@/features/admin/pages/UsersPage'
import AuditLogsPage from '@/features/admin/pages/AuditLogsPage'
// import MonitoringPage from '@/features/admin/pages/MonitoringPage'

import NotFoundPage from '@/shared/pages/NotFoundPage'

const router = createBrowserRouter([
  {
    element: <PublicLayout />,
    children: [
      { path: ROUTES.HOME, element: <HomePage /> },
      { path: ROUTES.EVENTS, element: <EventsPage /> },
      { path: ROUTES.EVENT_DETAIL(), element: <EventDetailPage /> },
      { path: ROUTES.MEDIA, element: <MediaPage /> },
      // { path: ROUTES.ABOUT, element: <AboutPage /> },   // thêm khi làm xong
      { path: '*', element: <NotFoundPage /> },           // 404 có header/footer
    ],
  },

  {
    element: <GuestRoute />,
    children: [
      {
        element: <AuthLayout />,
        children: [
          { path: ROUTES.LOGIN, element: <LoginPage /> },
          { path: ROUTES.REGISTER, element: <RegisterPage /> },
          { path: ROUTES.CHECK_EMAIL, element: <CheckEmailPage /> },
          { path: ROUTES.VERIFY_EMAIL, element: <VerifyEmailPage /> },
          { path: ROUTES.FORGOT_PASSWORD, element: <ForgotPasswordPage /> },
          { path: ROUTES.RESET_PASSWORD, element: <ResetPasswordPage /> },
        ],
      },
    ],
  },
  
  {
    element: <ProtectedRoute />,
    children: [
      {
        element: <PublicLayout />,
        children: [{ path: ROUTES.ACCOUNT, element: <AccountPage /> }],
      },
    ],
  },

  {
    path: ROUTES.ADMIN,
    element: <ProtectedRoute allowedRoles={['ADMIN']} />,
    children: [
      {
        element: <AdminLayout />,
        children: [
          { index: true, element: <Navigate to={ROUTES.ADMIN_DASHBOARD} replace /> },
          { path: ROUTES.ADMIN_DASHBOARD, element: <DashboardPage /> },
          { path: ROUTES.ADMIN_USERS, element: <UsersPage /> },
          { path: ROUTES.ADMIN_AUDIT_LOGS, element: <AuditLogsPage /> },
          // { path: ROUTES.ADMIN_MONITORING, element: <MonitoringPage /> },
        ],
      },
    ],
  },
])

export default router