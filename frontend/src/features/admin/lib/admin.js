import {
  formatEventTime,
  formatShortDate,
} from '@/shared/lib/utils'

// ======================================================
// ROLES
// ======================================================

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

// ======================================================
// ACCOUNT STATUS
// ======================================================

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

// ======================================================
// AUDIT ACTIONS
// ======================================================

export const AUDIT_ACTIONS = {
  USER_ROLE_CHANGED: {
    label: 'Thay đổi vai trò',
  },
  USER_ACCOUNT_STATUS_CHANGED: {
    label: 'Thay đổi trạng thái tài khoản',
  },

  MEMBERSHIP_REQUEST_APPROVED: {
    label: 'Chấp nhận yêu cầu tham gia',
  },
  MEMBERSHIP_REQUEST_REJECTED: {
    label: 'Từ chối yêu cầu tham gia',
  },
  MEMBERSHIP_LEFT: {
    label: 'Thành viên tự rời CLB',
  },
  MEMBERSHIP_REMOVED: {
    label: 'Xóa thành viên khỏi CLB',
  },

  CONTRIBUTION_CAMPAIGN_CREATED: {
    label: 'Tạo đợt đóng góp',
  },
  CONTRIBUTION_CAMPAIGN_UPDATED: {
    label: 'Cập nhật đợt đóng góp',
  },
  CONTRIBUTION_CAMPAIGN_OPENED: {
    label: 'Mở đợt đóng góp',
  },
  CONTRIBUTION_CAMPAIGN_CLOSED: {
    label: 'Đóng đợt đóng góp',
  },
  CONTRIBUTION_CAMPAIGN_CANCELLED: {
    label: 'Hủy đợt đóng góp',
  },

  CONTRIBUTION_CREATED: {
    label: 'Tạo khoản đóng góp',
  },
  CONTRIBUTION_REOPENED: {
    label: 'Mở lại khoản đóng góp',
  },
  CONTRIBUTION_CANCELLED: {
    label: 'Hủy khoản đóng góp',
  },
  CONTRIBUTION_UPDATED: {
    label: 'Cập nhật khoản đóng góp',
  },

  PAYMENT_CREATED: {
    label: 'Tạo giao dịch thanh toán',
  },
  PAYMENT_CANCELLED: {
    label: 'Hủy giao dịch thanh toán',
  },
  PAYMENT_CASH_CONFIRMED: {
    label: 'Xác nhận thanh toán tiền mặt',
  },
  PAYMENT_ONLINE_CONFIRMED: {
    label: 'Xác nhận thanh toán online',
  },
  PAYMENT_EXPIRED: {
    label: 'Giao dịch thanh toán hết hạn',
  },
  PAYMENT_ONLINE_UNALLOCATED: {
    label: 'Thanh toán online chưa được phân bổ',
  },

  EXPENSE_CREATED: {
    label: 'Tạo khoản chi',
  },
  EXPENSE_UPDATED: {
    label: 'Cập nhật khoản chi',
  },
  EXPENSE_DELETED: {
    label: 'Xóa khoản chi',
  },
  EXPENSE_EVIDENCE_ADDED: {
    label: 'Thêm chứng từ khoản chi',
  },
  EXPENSE_EVIDENCE_REMOVED: {
    label: 'Xóa chứng từ khoản chi',
  },

  OPENING_BALANCE_CREATED: {
    label: 'Tạo số dư đầu kỳ',
  },
  OPENING_BALANCE_CANCELLED: {
    label: 'Hủy số dư đầu kỳ',
  },

  EVENT_CREATED: {
    label: 'Tạo sự kiện',
  },
  EVENT_UPDATED: {
    label: 'Cập nhật sự kiện',
  },
  EVENT_CANCELLED: {
    label: 'Hủy sự kiện',
  },
  EVENT_COMPLETED: {
    label: 'Hoàn thành sự kiện',
  },

  MATCH_CREATED: {
    label: 'Tạo trận đấu',
  },
  MATCH_UPDATED: {
    label: 'Cập nhật trận đấu',
  },
  MATCH_RESULT_UPDATED: {
    label: 'Cập nhật tỷ số trận đấu',
  },
  MATCH_CANCELLED: {
    label: 'Hủy trận đấu',
  },
}

export const AUDIT_ACTION_VALUES = Object.keys(AUDIT_ACTIONS)

// ======================================================
// AUDIT TARGET TYPES
// ======================================================

export const AUDIT_TARGET_TYPES = {
  USER: 'Người dùng',
  MEMBERSHIP: 'Thành viên',
  MEMBERSHIP_REQUEST: 'Yêu cầu tham gia',
  CONTRIBUTION_CAMPAIGN: 'Đợt đóng góp',
  CONTRIBUTION: 'Khoản đóng góp / số dư đầu kỳ',
  PAYMENT: 'Thanh toán',
  EXPENSE: 'Khoản chi',
  EVENT: 'Sự kiện',
  MATCH: 'Trận đấu',
}

export const AUDIT_TARGET_TYPE_VALUES = Object.keys(
  AUDIT_TARGET_TYPES,
)

export function formatAuditTargetType(value) {
  return AUDIT_TARGET_TYPES[value] ?? value ?? 'Đối tượng'
}

// ======================================================
// AUDIT TARGET STATUS
// ======================================================

const CAMPAIGN_STATUSES = {
  DRAFT: 'Bản nháp',
  ACTIVE: 'Đang diễn ra',
  CLOSED: 'Đã kết thúc',
  CANCELLED: 'Đã hủy',
}

const CONTRIBUTION_STATUSES = {
  PENDING: 'Chờ xác nhận',
  CONFIRMED: 'Đã xác nhận',
  CANCELLED: 'Đã hủy',
}

const PAYMENT_STATUSES = {
  PENDING: 'Chờ thanh toán',
  SUCCEEDED: 'Thành công',
  CANCELLED: 'Đã hủy',
  EXPIRED: 'Hết hạn',
  FAILED: 'Thất bại',
}

const EVENT_STATUSES = {
  UPCOMING: 'Sắp diễn ra',
  ONGOING: 'Đang diễn ra',
  COMPLETED: 'Đã hoàn thành',
  CANCELLED: 'Đã hủy',
}

const MATCH_STATUSES = {
  SCHEDULED: 'Sắp diễn ra',
  COMPLETED: 'Đã kết thúc',
  CANCELLED: 'Đã hủy',
}

export function formatAuditTargetStatus(targetType, status) {
  if (status == null || status === '') return '—'

  switch (targetType) {
    case 'USER':
      return STATUSES[status]?.label ?? status

    case 'CONTRIBUTION':
      return CONTRIBUTION_STATUSES[status] ?? status

    case 'PAYMENT':
      return PAYMENT_STATUSES[status] ?? status

    case 'CONTRIBUTION_CAMPAIGN':
      return CAMPAIGN_STATUSES[status] ?? status

    case 'EVENT':
      return EVENT_STATUSES[status] ?? status

    case 'MATCH':
      return MATCH_STATUSES[status] ?? status  

    default:
      return status
  }
}

// ======================================================
// AUDIT FILTERS
// ======================================================

export const AUDIT_RANGES = [
  { value: '7d', label: '7 ngày gần nhất', days: 7 },
  { value: '30d', label: '30 ngày qua', days: 30 },
  { value: 'all', label: 'Tất cả thời gian', days: null },
]

export const PAGE_SIZES = [10, 20, 50]
export const DEFAULT_PAGE_SIZE = 10

// ======================================================
// AUDIT CHANGE FIELD LABELS
// ======================================================

export const CHANGE_FIELD_LABELS = {
  role: 'Vai trò',
  accountStatus: 'Trạng thái tài khoản',
  status: 'Trạng thái',

  campaignType: 'Loại đợt đóng góp',
  periodMonth: 'Tháng',
  periodYear: 'Năm',
  startAt: 'Ngày bắt đầu',
  endAt: 'Ngày kết thúc',

  name: 'Tên',
  amount: 'Số tiền',
  note: 'Ghi chú',
  description: 'Mô tả',
  expenseDate: 'Ngày chi',
  paidById: 'Người thanh toán',

  campaignId: 'Mã đợt đóng góp',
  campaignName: 'Tên đợt đóng góp',

  paymentStatus: 'Trạng thái thanh toán',
  contributionStatus: 'Trạng thái khoản đóng góp',
  paymentMethod: 'Phương thức thanh toán',
  paymentReference: 'Mã giao dịch',
  retryOfPaymentId: 'Giao dịch được thay thế',

  provider: 'Nhà cung cấp thanh toán',
  source: 'Nguồn xác nhận',
  providerTransactionId: 'Mã giao dịch nhà cung cấp',
  expectedAmount: 'Số tiền dự kiến',
  receivedAmount: 'Số tiền nhận được',

  evidenceId: 'Mã chứng từ',
  contentType: 'Loại nội dung chứng từ',
  sizeBytes: 'Dung lượng chứng từ',
  storageKey: 'Khóa lưu trữ chứng từ',

  reason: 'Lý do',
  changed: 'Nội dung thay đổi',

  opponent: 'Đối thủ',
  clubScore: 'Tỷ số CLB',
  opponentScore: 'Tỷ số đối thủ',
  homeScore: 'Tỷ số CLB',
  awayScore: 'Tỷ số đối thủ',
  cancelledMatchIds: 'Các trận đấu đã hủy',
  location: 'Địa điểm',
}

// ======================================================
// AUDIT CHANGE VALUE FORMATTER
// ======================================================

const CAMPAIGN_TYPES = {
  MONTHLY: 'Đóng góp định kỳ',
  SUPPLEMENTARY: 'Đóng góp bổ sung',
}

export function formatChangeValue(field, value) {
  if (value == null || value === '') return '—'

  if (field === 'role') {
    return ROLES[value]?.label ?? value
  }

  if (field === 'accountStatus') {
    return STATUSES[value]?.label ?? value
  }

  if (field === 'campaignType') {
    return CAMPAIGN_TYPES[value] ?? value
  }

  if (field === 'status') {
    return (
      CAMPAIGN_STATUSES[value] ??
      CONTRIBUTION_STATUSES[value] ??
      STATUSES[value]?.label ??
      PAYMENT_STATUSES[value] ??
      value
    )
  }

  if (field === 'paymentStatus') {
    return PAYMENT_STATUSES[value] ?? value
  }

  if (field === 'contributionStatus') {
    return CONTRIBUTION_STATUSES[value] ?? value
  }

  if (field === 'periodMonth') {
    return `Tháng ${value}`
  }

  if (
    field === 'amount' ||
    field === 'expectedAmount' ||
    field === 'receivedAmount'
  ) {
    const amount = Number(value)

    return Number.isFinite(amount)
      ? `${new Intl.NumberFormat('vi-VN').format(amount)} ₫`
      : String(value)
  }

  if (field === 'sizeBytes') {
    const bytes = Number(value)

    return Number.isFinite(bytes)
      ? `${new Intl.NumberFormat('vi-VN').format(bytes)} byte`
      : String(value)
  }

  if (typeof value === 'boolean') {
    return value ? 'Có' : 'Không'
  }

  if (typeof value === 'object') {
    return JSON.stringify(value)
  }

  return String(value)
}

// ======================================================
// DATE FORMATTER
// ======================================================

// "18/05/2025 14:30"
export function formatDateTime(iso) {
  return iso
    ? `${formatShortDate(iso)} ${formatEventTime(iso)}`
    : '—'
}

// ======================================================
// SYSTEM SERVICE STATUS
// ======================================================

export const SERVICE_STATUS = {
  healthy: {
    label: 'Hoạt động',
    badgeClass: 'bg-primary-soft text-primary',
    dotClass: 'bg-primary',
  },
  degraded: {
    label: 'Phản hồi chậm',
    badgeClass: 'bg-tertiary-container/10 text-tertiary-container',
    dotClass: 'bg-tertiary-container',
  },
  down: {
    label: 'Gián đoạn',
    badgeClass: 'bg-error-container/60 text-error',
    dotClass: 'bg-error',
  },
}

export function getOverallHealth(services = []) {
  if (services.some((service) => service.status === 'down')) {
    return 'down'
  }

  if (services.some((service) => service.status === 'degraded')) {
    return 'degraded'
  }

  return 'healthy'
}
