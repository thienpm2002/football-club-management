import { createBrowserRouter } from 'react-router-dom'

import GuestRoute from '@/routes/GuestRoute'
import { ROUTES } from '@/routes/paths'
import ProtectedRoute from '@/routes/ProtectedRoute'

import PublicLayout from '@/layouts/PublicLayout'
import AuthLayout from '@/layouts/AuthLayout'

import HomePage from '@/pages/public/HomePage'
import EventsPage from '@/pages/public/EventsPage'
import EventDetailPage from '@/pages/public/EventDetailPage'
import MediaPage from '@/pages/public/MediaPage'

import LoginPage from '@/pages/auth/LoginPage'
import RegisterPage from '@/pages/auth/RegisterPage'
import CheckEmailPage from '@/pages/auth/CheckEmailPage'
import VerifyEmailPage from '@/pages/auth/VerifyEmailPage'
import ForgotPasswordPage from '@/pages/auth/ForgotPasswordPage'
import ResetPasswordPage from '@/pages/auth/ResetPasswordPage'

import AccountPage from '@/pages/user/AccountPage'

import NotFoundPage from '@/pages/NotFoundPage'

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
])

export default router