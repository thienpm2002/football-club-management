import { lazy } from 'react'

export const AuthLayout = lazy(
  () => import('@/features/auth/layouts/AuthLayout'),
)

export const PublicLayout = lazy(
  () => import('@/shared/layouts/PublicLayout'),
)

export const ManagerLayout = lazy(
  () => import('@/features/manager/layouts/ManagerLayout'),
)

export const AdminLayout = lazy(
  () => import('@/features/admin/layouts/AdminLayout'),
)

export const HomePage = lazy(
  () => import('@/features/home/pages/HomePage'),
)

export const EventsPage = lazy(
  () => import('@/features/event/pages/EventsPage'),
)

export const EventDetailPage = lazy(
  () => import('@/features/event/pages/EventDetailPage'),
)

export const MatchVideosPage = lazy(
  () => import('@/features/event/pages/MatchVideosPage'),
)

export const MediaPage = lazy(
  () => import('@/features/media/pages/MediaPage'),
)

export const AccountPage = lazy(
  () => import('@/features/user/pages/AccountPage'),
)

export const MembershipRequestHistoryPage = lazy(
  () => import('@/features/membership/pages/MembershipRequestHistoryPage'),
)

export const MembershipMembersPage = lazy(
  () => import('@/features/membership/pages/MembershipMembersPage'),
)

export const FinancePage = lazy(
  () => import('@/features/finance/pages/FinancePage'),
)

export const FinanceCampaignDetailPage = lazy(
  () => import('@/features/finance/pages/FinanceCampaignDetailPage'),
)

export const MyContributionsPage = lazy(
  () => import('@/features/finance/pages/MyContributionsPage'),
)

export const ContributionDetailPage = lazy(
  () => import('@/features/finance/pages/ContributionDetailPage'),
)

export const OnlinePaymentStatusPage = lazy(
  () => import('@/features/finance/pages/OnlinePaymentStatusPage'),
)

export const ManagerFinancePage = lazy(
  () => import('@/features/manager/pages/ManagerFinancePage'),
)

export const ManagerCampaignDetailPage = lazy(
  () => import('@/features/manager/pages/ManagerCampaignDetailPage'),
)

export const MembershipRequestsPage = lazy(
  () => import('@/features/manager/pages/MembershipRequestsPage'),
)

export const ManagerDashboardPage = lazy(
  () => import('@/features/manager/pages/ManagerDashboardPage'),
)

export const ManagerMembersPage = lazy(
  () => import('@/features/manager/pages/ManagerMembersPage'),
)

export const ManagerMemberHistoryPage = lazy(
  () => import('@/features/manager/pages/ManagerMemberHistoryPage'),
)

export const ManagerEventsPage = lazy(
  () => import('@/features/manager/pages/ManagerEventsPage'),
)

export const ManagerEventDetailPage = lazy(
  () => import('@/features/manager/pages/ManagerEventDetailPage'),
)

export const ManagerMediaPage = lazy(
  () => import('@/features/manager/pages/ManagerMediaPage'),
)

export const DashboardPage = lazy(
  () => import('@/features/admin/pages/DashboardPage'),
)

export const UsersPage = lazy(
  () => import('@/features/admin/pages/UsersPage'),
)

export const AuditLogsPage = lazy(
  () => import('@/features/admin/pages/AuditLogsPage'),
)

export const LoginPage = lazy(
  () => import('@/features/auth/pages/LoginPage'),
)

export const RegisterPage = lazy(
  () => import('@/features/auth/pages/RegisterPage'),
)

export const CheckEmailPage = lazy(
  () => import('@/features/auth/pages/CheckEmailPage'),
)

export const VerifyEmailPage = lazy(
  () => import('@/features/auth/pages/VerifyEmailPage'),
)

export const ForgotPasswordPage = lazy(
  () => import('@/features/auth/pages/ForgotPasswordPage'),
)

export const ResetPasswordPage = lazy(
  () => import('@/features/auth/pages/ResetPasswordPage'),
)

export const NotFoundPage = lazy(
  () => import('@/shared/pages/NotFoundPage'),
)
