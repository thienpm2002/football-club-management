import { CheckCircle2, Clock3, XCircle } from 'lucide-react'

import { MEMBERSHIP_REQUEST_STATUS } from '@/features/membership/lib/membership'

export const MEMBERSHIP_REQUEST_STYLES = {
  [MEMBERSHIP_REQUEST_STATUS.PENDING]: {
    label: 'Đang chờ',
    Icon: Clock3,
    badge: 'bg-orange-100 text-orange-800',
    notice: 'border-orange-200 bg-orange-50',
    noticeIcon: 'text-orange-700',
  },
  [MEMBERSHIP_REQUEST_STATUS.APPROVED]: {
    label: 'Đã chấp nhận',
    Icon: CheckCircle2,
    badge: 'bg-green-100 text-green-800',
    notice: 'border-green-200 bg-green-50',
    noticeIcon: 'text-green-700',
  },
  [MEMBERSHIP_REQUEST_STATUS.REJECTED]: {
    label: 'Đã từ chối',
    Icon: XCircle,
    badge: 'bg-red-100 text-red-800',
    notice: 'border-red-200 bg-red-50',
    noticeIcon: 'text-red-700',
  },
}

export const MEMBERSHIP_REQUEST_MESSAGE_STYLE =
  'border-indigo-200 bg-indigo-50/80'