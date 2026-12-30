import { Suspense } from 'react'
import { createBrowserRouter, Navigate } from 'react-router-dom'

import GuestRoute from '@/routes/GuestRoute'
import { ROUTES } from '@/routes/paths'
import ProtectedRoute from '@/routes/ProtectedRoute'

import AppLoading from '@/shared/components/common/AppLoading'

import {
  AuthLayout,
  PublicLayout,
  ManagerLayout,
  AdminLayout,
  HomePage,
  EventsPage,
  EventDetailPage,
  MatchVideosPage,
  MediaPage,
  AccountPage,
  MembershipRequestHistoryPage,
  MembershipMembersPage,
  FinancePage,
  FinanceCampaignDetailPage,
  MyContributionsPage,
  ContributionDetailPage,
  OnlinePaymentStatusPage,
  ManagerFinancePage,
  ManagerCampaignDetailPage,
  MembershipRequestsPage,
  ManagerDashboardPage,
  ManagerMembersPage,
  ManagerMemberHistoryPage,
  ManagerEventsPage,
  ManagerEventDetailPage,
  ManagerMediaPage,
  DashboardPage,
  UsersPage,
  AuditLogsPage,
  LoginPage,
  RegisterPage,
  CheckEmailPage,
  VerifyEmailPage,
  ForgotPasswordPage,
  ResetPasswordPage,
  NotFoundPage,
} from '@/routes/routeComponents'

function renderLazy(Component) {
  return (
    <Suspense fallback={<AppLoading />}>
      <Component />
    </Suspense>
  )
}

const router = createBrowserRouter([
  {
    element: renderLazy(PublicLayout),
    children: [
      {
        path: ROUTES.HOME,
        element: renderLazy(HomePage),
      },
      {
        path: ROUTES.EVENTS,
        element: renderLazy(EventsPage),
      },
      {
        path: ROUTES.EVENT_DETAIL(),
        element: renderLazy(EventDetailPage),
      },
      {
        path: ROUTES.MATCH_VIDEOS(),
        element: renderLazy(MatchVideosPage),
      },
      {
        path: ROUTES.MEDIA,
        element: renderLazy(MediaPage),
      },
      {
        path: '*',
        element: renderLazy(NotFoundPage),
      },
    ],
  },

  {
    element: <GuestRoute />,
    children: [
      {
        element: renderLazy(AuthLayout),
        children: [
          {
            path: ROUTES.LOGIN,
            element: renderLazy(LoginPage),
          },
          {
            path: ROUTES.REGISTER,
            element: renderLazy(RegisterPage),
          },
          {
            path: ROUTES.CHECK_EMAIL,
            element: renderLazy(CheckEmailPage),
          },
          {
            path: ROUTES.VERIFY_EMAIL,
            element: renderLazy(VerifyEmailPage),
          },
          {
            path: ROUTES.FORGOT_PASSWORD,
            element: renderLazy(ForgotPasswordPage),
          },
          {
            path: ROUTES.RESET_PASSWORD,
            element: renderLazy(ResetPasswordPage),
          },
        ],
      },
    ],
  },

  {
    element: <ProtectedRoute />,
    children: [
      {
        element: renderLazy(PublicLayout),
        children: [
          {
            path: ROUTES.ACCOUNT,
            element: renderLazy(AccountPage),
          },
          {
            path: ROUTES.MEMBERSHIP_REQUEST_HISTORY,
            element: renderLazy(MembershipRequestHistoryPage),
          },
        ],
      },
    ],
  },

  {
    element: <ProtectedRoute requireActiveMembership />,
    children: [
      {
        element: renderLazy(PublicLayout),
        children: [
          {
            path: ROUTES.MEMBERSHIP_MEMBERS,
            element: renderLazy(MembershipMembersPage),
          },
          {
            path: ROUTES.FINANCE,
            element: renderLazy(FinancePage),
          },
          {
            path: ROUTES.FINANCE_CONTRIBUTIONS,
            element: renderLazy(MyContributionsPage),
          },
          {
            path: ROUTES.FINANCE_CAMPAIGN_DETAIL(),
            element: renderLazy(FinanceCampaignDetailPage),
          },
          {
            path: ROUTES.FINANCE_CONTRIBUTION_DETAIL(),
            element: renderLazy(ContributionDetailPage),
          },
          {
            path: ROUTES.FINANCE_PAYMENT_CHECKOUT(),
            element: renderLazy(OnlinePaymentStatusPage),
          },
          {
            path: ROUTES.FINANCE_PAYMENT_SUCCESS,
            element: renderLazy(OnlinePaymentStatusPage),
          },
          {
            path: ROUTES.FINANCE_PAYMENT_ERROR,
            element: renderLazy(OnlinePaymentStatusPage),
          },
          {
            path: ROUTES.FINANCE_PAYMENT_CANCEL,
            element: renderLazy(OnlinePaymentStatusPage),
          },
        ],
      },
    ],
  },

  {
    path: ROUTES.ADMIN,
    element: <ProtectedRoute allowedRoles={['ADMIN']} />,
    children: [
      {
        element: renderLazy(AdminLayout),
        children: [
          {
            index: true,
            element: (
              <Navigate
                to={ROUTES.ADMIN_DASHBOARD}
                replace
              />
            ),
          },
          {
            path: ROUTES.ADMIN_DASHBOARD,
            element: renderLazy(DashboardPage),
          },
          {
            path: ROUTES.ADMIN_USERS,
            element: renderLazy(UsersPage),
          },
          {
            path: ROUTES.ADMIN_AUDIT_LOGS,
            element: renderLazy(AuditLogsPage),
          },
        ],
      },
    ],
  },

  {
    path: ROUTES.MANAGER,
    element: <ProtectedRoute allowedRoles={['CLUB_MANAGER']} />,
    children: [
      {
        element: renderLazy(ManagerLayout),
        children: [
          {
            index: true,
            element: (
              <Navigate
                to={ROUTES.MANAGER_DASHBOARD}
                replace
              />
            ),
          },
          {
            path: ROUTES.MANAGER_DASHBOARD,
            element: renderLazy(ManagerDashboardPage),
          },
          {
            path: ROUTES.MANAGER_MEMBERSHIP_REQUESTS,
            element: renderLazy(MembershipRequestsPage),
          },
          {
            path: ROUTES.MANAGER_MEMBERS,
            element: renderLazy(ManagerMembersPage),
          },
          {
            path: ROUTES.MANAGER_MEMBER_HISTORY,
            element: renderLazy(ManagerMemberHistoryPage),
          },
          {
            path: ROUTES.MANAGER_FINANCE,
            element: renderLazy(ManagerFinancePage),
          },
          {
            path: ROUTES.MANAGER_EVENTS,
            element: renderLazy(ManagerEventsPage),
          },
          {
            path: ROUTES.MANAGER_MEDIA,
            element: renderLazy(ManagerMediaPage),
          },
          {
            path: ROUTES.MANAGER_EVENT_DETAIL(),
            element: renderLazy(ManagerEventDetailPage),
          },
          {
            path: ROUTES.MANAGER_FINANCE_CAMPAIGN_DETAIL(),
            element: renderLazy(ManagerCampaignDetailPage),
          },
        ],
      },
    ],
  },
])

export default router