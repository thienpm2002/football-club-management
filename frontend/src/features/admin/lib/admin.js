import {
  formatEventTime,
  formatShortDate,
} from '@/shared/lib/utils'

// Hằng số + hàm thuần cho khu quản trị (người dùng, nhật ký, giám sát).
// Mã vai trò / trạng thái đúng như backend dùng (USER, CLUB_MANAGER, ADMIN ...).
export const ROLES = {
  USER: {
    label: 'Người dùng',
    description: 'Xem thông tin cá nhân, tham gia sinh hoạt và theo dõi CLB.',
    badgeClass: 'bg-surface-container text-on-surface-variant',
  },
  CLUB_MANAGER: {
    label: 'Quản lý CLB',
    description: 'Quản lý lịch thi đấu, sự kiện và thành viên của CLB.',
    badgeClass: 'bg-primary-soft text-primary',
  },
  ADMIN: {
    label: 'Quản trị viên',
    description: 'Toàn quyền quản trị người dùng và hệ thống.',
    badgeClass: 'bg-secondary-fixed text-on-secondary-fixed-variant',
  },
}
export const ROLE_VALUES = Object.keys(ROLES)

export const STATUSES = {
  ACTIVE: {
    label: 'Đang hoạt động',
    description: 'Tài khoản đăng nhập và sử dụng bình thường.',
    badgeClass: 'bg-primary-soft text-primary',
    dotClass: 'bg-primary',
  },
  LOCKED: {
    label: 'Đã khóa',
    description: 'Tạm thời không cho đăng nhập, có thể mở khóa bất cứ lúc nào.',
    badgeClass: 'bg-tertiary-container/10 text-tertiary-container',
    dotClass: 'bg-tertiary-container',
  },
  DISABLED: {
    label: 'Vô hiệu hóa',
    description: 'Ngừng sử dụng tài khoản (vi phạm nghiêm trọng hoặc theo yêu cầu).',
    badgeClass: 'bg-error-container/60 text-error',
    dotClass: 'bg-error',
  },
  ANONYMIZED: {
    label: 'Đã ẩn danh',
    description: 'Xóa vĩnh viễn thông tin cá nhân. Không thể hoàn tác.',
    badgeClass: 'bg-surface-container text-on-surface-variant',
    dotClass: 'bg-outline',
  },
}
export const STATUS_VALUES = Object.keys(STATUSES)

export const VERIFIED_FILTERS = [
  { value: 'ALL', label: 'Mọi trạng thái email' },
  { value: 'VERIFIED', label: 'Đã xác thực email' },
  { value: 'UNVERIFIED', label: 'Chưa xác thực email' },
]

export const AUDIT_ACTIONS = {
  USER_ROLE_CHANGED: {
    label: 'Thay đổi vai trò',
  },
  USER_ACCOUNT_STATUS_CHANGED: {
    label: 'Thay đổi trạng thái tài khoản',
  },
  MEMBERSHIP_REQUEST_APPROVED: {
    label: 'Chấp nhận thành viên'
  },
  MEMBERSHIP_REQUEST_REJECTED: {
    label: 'Từ chối yêu cầu thành viên'
  },
  MEMBERSHIP_LEFT: {
    label: 'Thành viên tự rời CLB'
  },
  MEMBERSHIP_REMOVED: {
    label: 'Quản lý xóa thành viên'
  }
}

export const AUDIT_ACTION_VALUES = Object.keys(AUDIT_ACTIONS)

export const AUDIT_RANGES = [
  { value: '7d', label: '7 ngày gần nhất', days: 7 },
  { value: '30d', label: '30 ngày qua', days: 30 },
  { value: 'all', label: 'Tất cả thời gian', days: null },
]

export const PAGE_SIZES = [10, 20, 50]
export const DEFAULT_PAGE_SIZE = 10

export const CHANGE_FIELD_LABELS = {
  role: 'Vai trò',
  accountStatus: 'Trạng thái tài khoản',
}

export function formatChangeValue(field, value) {
  if (field === 'role') {
    return ROLES[value]?.label ?? value
  }

  if (field === 'accountStatus') {
    return STATUSES[value]?.label ?? value
  }

  return String(value ?? '—')
}

// "18/05/2025 14:30"
export function formatDateTime(iso) {
  return iso ? `${formatShortDate(iso)} ${formatEventTime(iso)}` : '—'
}

// Trạng thái từng dịch vụ + trạng thái chung của hệ thống.
export const SERVICE_STATUS = {
  healthy: { label: 'Hoạt động', badgeClass: 'bg-primary-soft text-primary', dotClass: 'bg-primary' },
  degraded: { label: 'Phản hồi chậm', badgeClass: 'bg-tertiary-container/10 text-tertiary-container', dotClass: 'bg-tertiary-container' },
  down: { label: 'Gián đoạn', badgeClass: 'bg-error-container/60 text-error', dotClass: 'bg-error' },
}

export function getOverallHealth(services = []) {
  if (services.some((service) => service.status === 'down')) return 'down'
  if (services.some((service) => service.status === 'degraded')) return 'degraded'
  return 'healthy'
}