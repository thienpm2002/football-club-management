import { createBrowserRouter } from 'react-router-dom'

import GuestRoute from '@/routes/GuestRoute'
import { ROUTES } from '@/routes/paths'
import ProtectedRoute from '@/routes/ProtectedRoute'

import PublicLayout from '@/shared/layouts/PublicLayout'
import AuthLayout from '@/features/auth/layouts/AuthLayout'

import HomePage from '@/features/home/pages/HomePage'
import EventsPage from '@/features/event/pages/EventsPage'
import EventDetailPage from '@/features/event/pages/EventDetailPage'
import MediaPage from '@/features/media/pages/MediaPage'

import LoginPage from '@/features/auth/pages/LoginPage'
import RegisterPage from '@/features/auth/pages/RegisterPage'
import CheckEmailPage from '@/features/auth/pages/CheckEmailPage'
import VerifyEmailPage from '@/features/auth/pages/VerifyEmailPage'
import ForgotPasswordPage from '@/features/auth/pages/ForgotPasswordPage'
import ResetPasswordPage from '@/features/auth/pages/ResetPasswordPage'

import AccountPage from '@/features/user/pages/AccountPage'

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
])

export default router