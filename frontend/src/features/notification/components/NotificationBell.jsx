import { useState } from 'react'
import { Popover } from '@base-ui/react/popover'
import {
  Bell,
  BellOff,
  CheckCheck,
  LogOut,
  RefreshCw,
  ShieldCheck,
  UserCheck,
  UserMinus,
  UserPlus,
  UserX,
  Wallet,
  Clock,
  ReceiptText
} from 'lucide-react'

import useNotifications from '@/features/notification/hooks/useNotifications'
import useNotificationNavigation from '@/features/notification/hooks/useNotificationNavigation'

import { formatRelativeTime, cn } from '@/shared/lib/utils'

import { getErrorMessage } from '@/shared/lib/errors/api-error'

const TYPE_STYLES = {
  MEMBERSHIP_REQUEST_CREATED: {
    icon: UserPlus,
    className: 'bg-primary-soft text-primary',
  },
  MEMBERSHIP_REQUEST_CANCELLED: {
    icon: UserX,
    className: 'bg-surface-container text-on-surface-variant',
  },
  MEMBERSHIP_REQUEST_APPROVED: {
    icon: UserCheck,
    className: 'bg-primary-soft text-primary',
  },
  MEMBERSHIP_REQUEST_REJECTED: {
    icon: UserX,
    className: 'bg-error-container/60 text-error',
  },
  MEMBERSHIP_LEFT: {
    icon: LogOut,
    className: 'bg-secondary-fixed text-on-secondary-fixed-variant',
  },
  MEMBERSHIP_REMOVED: {
    icon: UserMinus,
    className: 'bg-tertiary-container/10 text-tertiary-container',
  },
  USER_ROLE_CHANGED: {
    icon: ShieldCheck,
    className: 'bg-secondary-fixed text-on-secondary-fixed-variant',
  },
  OPEN_CONTRIBUTION_CAMPAIGN: {
    icon: Wallet,
    className: 'bg-green-100 text-green-700',
  },
  CLOSE_CONTRIBUTION_CAMPAIGN: {
    icon: Wallet,
    className: 'bg-surface-container text-on-surface-variant',
  },
  CANCEL_CONTRIBUTION_CAMPAIGN: {
    icon: Wallet,
    className: 'bg-error-container/60 text-error',
  },
  PAYMENT_CONFIRMED: {
    icon: Wallet,
    className: 'bg-green-100 text-green-700',
  },

  PAYMENT_CASH_PENDING: {
    icon: Clock,
    className: 'bg-amber-100 text-amber-700',
  },

  PAYMENT_CASH_CANCELLED: {
    icon: Wallet,
    className: 'bg-error-container/60 text-error',
  },

  EXPENSE_CREATED: {
    icon: ReceiptText,
    className: 'bg-red-100 text-red-700',
  },
}

function NotificationRow({ item, onOpen }) {
  const style = TYPE_STYLES[item.type] ?? {
    icon: Bell,
    className: 'bg-surface-container text-on-surface-variant',
  }

  const TypeIcon = style.icon

  return (
    <li>
      <button
        type="button"
        onClick={() => onOpen(item)}
        className={cn(
          'flex w-full cursor-pointer items-start gap-3 px-4 py-3 text-left transition-colors',
          'hover:bg-surface-container-low focus-visible:bg-surface-container-low focus-visible:outline-none',
          !item.isRead && 'bg-primary-soft/40',
        )}
      >
        <span
          className={cn(
            'mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full',
            style.className,
          )}
        >
          <TypeIcon size={18} />
        </span>

        <span className="min-w-0 flex-1">
          <span
            className={cn(
              'line-clamp-2 block text-body-sm text-on-surface',
              !item.isRead ? 'font-bold' : 'font-medium',
            )}
          >
            {item.title}
          </span>

          {item.content && (
            <span className="mt-0.5 line-clamp-2 block text-xs text-on-surface-variant">
              {item.content}
            </span>
          )}

          <span className="mt-1 block text-[11px] font-medium text-outline">
            {formatRelativeTime(item.createdAt)}
          </span>
        </span>

        {!item.isRead && (
          <span
            aria-label="Chưa đọc"
            className="mt-2 size-2.5 shrink-0 rounded-full bg-primary"
          />
        )}
      </button>
    </li>
  )
}

function NotificationBell() {
  const [open, setOpen] = useState(false)

  const {
    items,
    unreadCount,
    isLoading,
    isLoadingMore,
    isMarkingAll,
    error,
    hasNext,
    loadFirstPage,
    loadMore,
    markAsRead,
    markAllAsRead,
  } = useNotifications()


  const { handleNotificationClick } =
    useNotificationNavigation({
      onClose: () => setOpen(false),
      markAsRead,
  })

  function handleOpenChange(nextOpen) {
    setOpen(nextOpen)

    if (nextOpen) {
      loadFirstPage()
    }
  }

  function handleListScroll(event) {
    const element = event.currentTarget

    const distanceToBottom =
      element.scrollHeight -
      element.scrollTop -
      element.clientHeight

    if (distanceToBottom < 80 && hasNext && !isLoadingMore) {
      loadMore()
    }
  }

  return (
    <Popover.Root open={open} onOpenChange={handleOpenChange}>
      <Popover.Trigger
        aria-label={
          unreadCount > 0
            ? `Thông báo, ${unreadCount} chưa đọc`
            : 'Thông báo'
        }
        className="relative flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full text-on-surface-variant transition-colors hover:bg-surface-container-low hover:text-primary data-popup-open:bg-surface-container-low data-popup-open:text-primary"
      >
        <Bell size={22} />

        {unreadCount > 0 && (
          <span
            aria-hidden="true"
            className="absolute top-0.5 right-0.5 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-error px-1 text-[10px] leading-none font-bold text-white ring-2 ring-white"
          >
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </Popover.Trigger>

      <Popover.Portal>
        <Popover.Positioner
          side="bottom"
          align="end"
          sideOffset={10}
          className="z-60"
        >
          <Popover.Popup className="w-[min(24rem,calc(100vw-2rem))] overflow-hidden rounded-xl border border-surface-dim/60 bg-card shadow-xl outline-none animate-in fade-in zoom-in-95 duration-150">
            {/* Header */}
            <div className="flex items-center justify-between gap-3 border-b border-surface-dim/50 px-4 py-3">
              <Popover.Title className="text-title-md font-bold text-on-surface">
                Thông báo
              </Popover.Title>

              <button
                type="button"
                onClick={markAllAsRead}
                disabled={unreadCount === 0 || isMarkingAll}
                className="flex shrink-0 cursor-pointer items-center gap-1.5 text-xs font-semibold text-secondary transition-colors hover:text-on-secondary-fixed-variant disabled:cursor-not-allowed disabled:opacity-40"
              >
                {isMarkingAll ? (
                  <RefreshCw size={15} className="animate-spin" />
                ) : (
                  <CheckCheck size={16} />
                )}

                Đánh dấu đã đọc tất cả
              </button>
            </div>

            {/* Danh sách */}
            <div
              onScroll={handleListScroll}
              className="max-h-[min(24rem,60vh)] overflow-y-auto overscroll-contain"
            >
              {isLoading ? (
                <div
                  aria-busy="true"
                  className="space-y-4 p-4"
                >
                  {[0, 1, 2].map((key) => (
                    <div key={key} className="flex gap-3">
                      <div className="size-9 shrink-0 animate-pulse rounded-full bg-surface-container" />

                      <div className="flex-1 space-y-2">
                        <div className="h-3 w-4/5 animate-pulse rounded bg-surface-container" />
                        <div className="h-3 w-2/5 animate-pulse rounded bg-surface-container" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : error ? (
                <div className="flex flex-col items-center px-6 py-8 text-center">
                  <p className="text-body-sm font-semibold text-on-surface">
                    Không thể tải thông báo
                  </p>

                  <p className="mt-1 text-xs text-on-surface-variant">
                    {getErrorMessage(error, 'Vui lòng thử lại sau.')}
                  </p>

                  <button
                    type="button"
                    onClick={loadFirstPage}
                    className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-primary/90"
                  >
                    <RefreshCw size={14} />
                    Thử lại
                  </button>
                </div>
              ) : items.length === 0 ? (
                <div className="flex flex-col items-center px-6 py-10 text-center">
                  <div className="mb-3 flex size-12 items-center justify-center rounded-full bg-surface-container-low text-outline">
                    <BellOff size={24} />
                  </div>

                  <p className="text-body-md font-semibold text-on-surface">
                    Bạn chưa có thông báo nào
                  </p>

                  <p className="mt-1 text-body-sm text-on-surface-variant">
                    Các hoạt động liên quan đến thành viên, tài chính và tài khoản sẽ được hiển thị tại đây.
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-surface-dim/40">
                  {items.map((item) => (
                    <NotificationRow
                      key={item.id}
                      item={item}
                      onOpen={handleNotificationClick}
                    />
                  ))}
                </ul>
              )}

              {/* Trạng thái tải trang tiếp theo */}
              {isLoadingMore && (
                <div
                  aria-label="Đang tải thêm thông báo"
                  className="flex items-center justify-center gap-2 border-t border-surface-dim/40 px-4 py-3 text-xs text-on-surface-variant"
                >
                  <RefreshCw size={14} className="animate-spin" />
                  Đang tải thêm...
                </div>
              )}

              {!isLoading && !error && items.length > 0 && !hasNext && (
                <p className="border-t border-surface-dim/40 px-4 py-3 text-center text-[11px] text-outline">
                  Bạn đã xem hết thông báo
                </p>
              )}
            </div>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  )
}

export default NotificationBell
