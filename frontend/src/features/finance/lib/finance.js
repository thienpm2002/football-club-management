export const CAMPAIGN_STATUS = {
  DRAFT: {
    label: 'Bản nháp',
    className: 'bg-surface-container text-on-surface-variant',
  },
  ACTIVE: {
    label: 'Đang diễn ra',
    className: 'bg-green-100 text-green-800',
  },
  CLOSED: {
    label: 'Đã kết thúc',
    className: 'bg-slate-100 text-slate-700',
  },
  CANCELLED: {
    label: 'Đã hủy',
    className: 'bg-red-100 text-red-700',
  },
}

export const CAMPAIGN_TYPE = {
  MONTHLY: 'Định kỳ',
  SUPPLEMENTARY: 'Bổ sung',
}

export function formatCurrency(value) {
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(value ?? 0)
}

export function formatDate(value) {
  if (!value) return 'Chưa cập nhật'

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return 'Chưa cập nhật'
  }

  return new Intl.DateTimeFormat('vi-VN').format(date)
}

export function getCampaignPeriod(campaign) {
  if (
    campaign.campaignType === 'MONTHLY' &&
    campaign.periodMonth &&
    campaign.periodYear
  ) {
    return `Tháng ${String(campaign.periodMonth).padStart(2, '0')}/${campaign.periodYear}`
  }

  return 'Đợt đóng góp bổ sung'
}


export const CONTRIBUTION_STATUS = {
  PENDING: {
    label: 'Chờ thanh toán',
    className: 'bg-amber-100 text-amber-800',
  },

  CONFIRMED: {
    label: 'Đã xác nhận',
    className: 'bg-green-100 text-green-800',
  },

  CANCELLED: {
    label: 'Đã hủy',
    className: 'bg-red-100 text-red-700',
  },
}

export const CONTRIBUTION_TYPE = {
  NORMAL: 'Đóng góp thông thường',
  OPENING_BALANCE: 'Đóng góp số dư đầu kỳ',
}

export const PAYMENT_METHOD = {
  CASH: 'Tiền mặt',
  ONLINE_GATEWAY: 'Thanh toán trực tuyến',
}

export const PAYMENT_STATUS = {
  PENDING: {
    label: 'Đang chờ thanh toán',
    className: 'bg-amber-100 text-amber-800',
  },

  SUCCEEDED: {
    label: 'Thành công',
    className: 'bg-green-100 text-green-800',
  },

  FAILED: {
    label: 'Thất bại',
    className: 'bg-red-100 text-red-700',
  },

  CANCELLED: {
    label: 'Đã hủy',
    className: 'bg-slate-100 text-slate-700',
  },

  EXPIRED: {
    label: 'Đã hết hạn',
    className: 'bg-slate-100 text-slate-700',
  },
}

export function formatDateTime(value) {
  if (!value) return 'Chưa cập nhật'

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return 'Chưa cập nhật'
  }

  return new Intl.DateTimeFormat('vi-VN', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(date)
}
