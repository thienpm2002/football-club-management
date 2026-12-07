import { ROUTES } from './paths'

export const PUBLIC_NAV_ITEMS = [
  { label: 'Trang chủ', to: ROUTES.HOME, end: true },
  { label: 'Sự kiện & Trận đấu', to: ROUTES.EVENTS },
  { label: 'Thư viện ảnh', to: ROUTES.MEDIA },
  { label: 'Giới thiệu CLB', to: ROUTES.ABOUT },
]

// key dùng để chọn icon trong AdminSidebar.
export const ADMIN_NAV_ITEMS = [
  { icon: 'dashboard', label: 'Tổng quan', to: ROUTES.ADMIN_DASHBOARD },
  { icon: 'users', label: 'Người dùng', to: ROUTES.ADMIN_USERS },
  { icon: 'audit', label: 'Nhật ký quản trị', to: ROUTES.ADMIN_AUDIT_LOGS },
  // { key: 'monitoring', label: 'Giám sát hệ thống', to: ROUTES.ADMIN_MONITORING },
]