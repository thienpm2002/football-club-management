import {
  UserCog,
  LockKeyhole,
  UserCheck,
  UserX,
  LogOut,
  UserMinus,
} from 'lucide-react'

import { AUDIT_ACTIONS } from '@/features/admin/lib/admin'
import { cn } from '@/shared/lib/utils'

const META = {
  USER_ROLE_CHANGED: {
    icon: UserCog,
    tone: 'bg-secondary-fixed text-on-secondary-fixed-variant',
  },

  USER_ACCOUNT_STATUS_CHANGED: {
    icon: LockKeyhole,
    tone: 'bg-tertiary-container/10 text-tertiary-container',
  },

  MEMBERSHIP_REQUEST_APPROVED: {
    icon: UserCheck,
    tone: 'bg-green-100 text-green-700',
  },

  MEMBERSHIP_REQUEST_REJECTED: {
    icon: UserX,
    tone: 'bg-error-container/20 text-error',
  },

  MEMBERSHIP_LEFT: {
    icon: LogOut,
    tone: 'bg-secondary-fixed text-on-secondary-fixed-variant',
  },

  MEMBERSHIP_REMOVED: {
    icon: UserMinus,
    tone: 'bg-error-container/20 text-error',
  },
}

const FALLBACK = {
  icon: LockKeyhole,
  tone: 'bg-surface-container text-on-surface-variant',
}

// Icon tròn theo loại hành động.
export default function AuditActionIcon({ action, className }) {
  const { icon: ActionIcon, tone } = META[action] ?? FALLBACK

  return (
    <span
      className={cn(
        'flex size-9 shrink-0 items-center justify-center rounded-full',
        tone,
        className,
      )}
    >
      <ActionIcon size={18} />
    </span>
  )
}

// Huy hiệu có chữ trong bảng nhật ký.
export function AuditActionBadge({ action }) {
  const { icon: ActionIcon, tone } = META[action] ?? FALLBACK

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap',
        tone,
      )}
    >
      <ActionIcon size={14} />
      {AUDIT_ACTIONS[action]?.label ?? action}
    </span>
  )
}
