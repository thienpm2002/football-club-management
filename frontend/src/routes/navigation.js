import { ROUTES } from './paths'

export const PUBLIC_NAV_ITEMS = [
  { label: 'Trang chủ', to: ROUTES.HOME, end: true },
  { label: 'Sự kiện & Trận đấu', to: ROUTES.EVENTS },
  { label: 'Thư viện', to: ROUTES.MEDIA },
]

export const MANAGER_NAV_ITEMS = [
  { icon: 'dashboard', label: 'Tổng quan', to: ROUTES.MANAGER_DASHBOARD },
  { icon: 'membership-requests',label: 'Yêu cầu tham gia CLB',to: ROUTES.MANAGER_MEMBERSHIP_REQUESTS },
  { icon: 'users', label: 'Quản lý thành viên', to: ROUTES.MANAGER_MEMBERS },
  { icon: 'history', label: 'Lịch sử thành viên', to: ROUTES.MANAGER_MEMBER_HISTORY },
  { icon: 'wallet', label: 'Quản lý tài chính', to: ROUTES.MANAGER_FINANCE },
  { icon: 'calendar', label: 'Sự kiện & Trận đấu', to: ROUTES.MANAGER_EVENTS },
  { icon: 'media', label: 'Thư viện ảnh', to: ROUTES.MANAGER_MEDIA },
]

// key dùng để chọn icon trong AdminSidebar.
export const ADMIN_NAV_ITEMS = [
  { icon: 'dashboard', label: 'Tổng quan', to: ROUTES.ADMIN_DASHBOARD },
  { icon: 'users', label: 'Người dùng', to: ROUTES.ADMIN_USERS },
  { icon: 'audit', label: 'Nhật ký quản trị', to: ROUTES.ADMIN_AUDIT_LOGS },
  // { key: 'monitoring', label: 'Giám sát hệ thống', to: ROUTES.ADMIN_MONITORING },
]