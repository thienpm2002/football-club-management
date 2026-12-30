import {
  UserCog,
  LockKeyhole,
  UserCheck,
  UserX,
  LogOut,
  UserMinus,
  FolderPlus,
  Pencil,
  FolderOpen,
  FolderCheck,
  FolderX,
  HandCoins,
  BadgeCheck,
  BadgeX,
  Wallet,
  WalletCards,
  Timer,
  AlertTriangle,
  ReceiptText,
  Trash2,
  FilePlus2,
  FileX2,
  CalendarDays,
  Trophy,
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

  CONTRIBUTION_CAMPAIGN_CREATED: {
    icon: FolderPlus,
    tone: 'bg-primary-soft text-primary',
  },
  CONTRIBUTION_CAMPAIGN_UPDATED: {
    icon: Pencil,
    tone: 'bg-secondary-fixed text-on-secondary-fixed-variant',
  },
  CONTRIBUTION_CAMPAIGN_OPENED: {
    icon: FolderOpen,
    tone: 'bg-green-100 text-green-700',
  },
  CONTRIBUTION_CAMPAIGN_CLOSED: {
    icon: FolderCheck,
    tone: 'bg-slate-100 text-slate-700',
  },
  CONTRIBUTION_CAMPAIGN_CANCELLED: {
    icon: FolderX,
    tone: 'bg-error-container/20 text-error',
  },

  CONTRIBUTION_CREATED: {
    icon: HandCoins,
    tone: 'bg-primary-soft text-primary',
  },
  CONTRIBUTION_REOPENED: {
    icon: FolderOpen,
    tone: 'bg-secondary-fixed text-on-secondary-fixed-variant',
  },
  CONTRIBUTION_CANCELLED: {
    icon: BadgeX,
    tone: 'bg-error-container/20 text-error',
  },
  CONTRIBUTION_UPDATED: {
    icon: Pencil,
    tone: 'bg-secondary-fixed text-on-secondary-fixed-variant',
  },

  PAYMENT_CREATED: {
    icon: Wallet,
    tone: 'bg-primary-soft text-primary',
  },
  PAYMENT_CANCELLED: {
    icon: WalletCards,
    tone: 'bg-error-container/20 text-error',
  },
  PAYMENT_CASH_CONFIRMED: {
    icon: BadgeCheck,
    tone: 'bg-green-100 text-green-700',
  },
  PAYMENT_ONLINE_CONFIRMED: {
    icon: BadgeCheck,
    tone: 'bg-green-100 text-green-700',
  },
  PAYMENT_EXPIRED: {
    icon: Timer,
    tone: 'bg-tertiary-container/10 text-tertiary-container',
  },
  PAYMENT_ONLINE_UNALLOCATED: {
    icon: AlertTriangle,
    tone: 'bg-error-container/20 text-error',
  },

  EXPENSE_CREATED: {
    icon: ReceiptText,
    tone: 'bg-primary-soft text-primary',
  },
  EXPENSE_UPDATED: {
    icon: Pencil,
    tone: 'bg-secondary-fixed text-on-secondary-fixed-variant',
  },
  EXPENSE_DELETED: {
    icon: Trash2,
    tone: 'bg-error-container/20 text-error',
  },
  EXPENSE_EVIDENCE_ADDED: {
    icon: FilePlus2,
    tone: 'bg-primary-soft text-primary',
  },
  EXPENSE_EVIDENCE_REMOVED: {
    icon: FileX2,
    tone: 'bg-error-container/20 text-error',
  },

  OPENING_BALANCE_CREATED: {
    icon: WalletCards,
    tone: 'bg-primary-soft text-primary',
  },
  OPENING_BALANCE_CANCELLED: {
    icon: WalletCards,
    tone: 'bg-error-container/20 text-error',
  },

  EVENT_CREATED: {
    icon: CalendarDays,
    tone: 'bg-primary-soft text-primary',
  },
  EVENT_UPDATED: {
    icon: Pencil,
    tone: 'bg-secondary-fixed text-on-secondary-fixed-variant',
  },
  EVENT_CANCELLED: {
    icon: CalendarDays,
    tone: 'bg-error-container/20 text-error',
  },
  EVENT_COMPLETED: {
    icon: CalendarDays,
    tone: 'bg-green-100 text-green-700',
  },

  MATCH_CREATED: {
    icon: Trophy,
    tone: 'bg-primary-soft text-primary',
  },
  MATCH_UPDATED: {
    icon: Pencil,
    tone: 'bg-secondary-fixed text-on-secondary-fixed-variant',
  },
  MATCH_RESULT_UPDATED: {
    icon: Trophy,
    tone: 'bg-green-100 text-green-700',
  },
  MATCH_CANCELLED: {
    icon: Trophy,
    tone: 'bg-error-container/20 text-error',
  },
}

const FALLBACK = {
  icon: LockKeyhole,
  tone: 'bg-surface-container text-on-surface-variant',
}

export default function AuditActionIcon({
  action,
  className,
}) {
  const {
    icon: ActionIcon,
    tone,
  } = META[action] ?? FALLBACK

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

export function AuditActionBadge({ action }) {
  const {
    icon: ActionIcon,
    tone,
  } = META[action] ?? FALLBACK

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap',
        tone,
      )}
    >
      <ActionIcon size={14} />

      {AUDIT_ACTIONS[action]?.label ?? action ?? 'Hoạt động khác'}
    </span>
  )
}