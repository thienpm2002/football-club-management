import { BadgeCheck, MailWarning } from 'lucide-react'

import { ROLES, STATUSES } from '@/features/admin/lib/admin'
import { cn } from '@/shared/lib/utils'

export function RoleBadge({ role, className }) {
  const meta = ROLES[role]

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold',
        meta?.badgeClass,
        className,
      )}
    >
      {meta?.label ?? role}
    </span>
  )
}

export function AccountStatusBadge({ accountStatus, className }) {
  const meta = STATUSES[accountStatus]

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold',
        meta?.badgeClass,
        className,
      )}
    >
      <span className={cn('size-1.5 rounded-full', meta?.dotClass)} />
      {meta?.label ?? accountStatus}
    </span>
  )
}

export function VerifiedBadge({ verified }) {
  return verified ? (
    <span className="inline-flex items-center gap-1 text-xs font-medium text-primary">
      <BadgeCheck size={14} />
      Đã xác thực
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 text-xs font-medium text-tertiary-container">
      <MailWarning size={14} />
      Chưa xác thực
    </span>
  )
}
