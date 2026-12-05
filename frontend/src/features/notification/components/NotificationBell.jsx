import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Popover } from '@base-ui/react/popover'
import { Bell, BellOff, CalendarDays, CheckCheck, Megaphone, MessageCircle, Trophy } from 'lucide-react'

import useNotifications from '@/features/notification/hooks/useNotifications'
import { formatRelativeTime } from '@/features/media/lib/media'
import { cn } from '@/shared/lib/utils'

const TYPE_STYLES = {
  event: { icon: CalendarDays, className: 'bg-primary-soft text-primary' },
  match: { icon: Trophy, className: 'bg-secondary-fixed text-on-secondary-fixed-variant' },
  comment: { icon: MessageCircle, className: 'bg-tertiary-container/10 text-tertiary-container' },
  system: { icon: Megaphone, className: 'bg-surface-container text-on-surface-variant' },
}

function NotificationRow({ item, onOpen }) {
  const style = TYPE_STYLES[item.type] ?? TYPE_STYLES.system
  const TypeIcon = style.icon

  return (
    <li>
      <Link
        to={item.link}
        onClick={() => onOpen(item)}
        className={cn(
          'flex items-start gap-3 px-4 py-3 transition-colors hover:bg-surface-container-low focus-visible:bg-surface-container-low focus-visible:outline-none',
          !item.read && 'bg-primary-soft/40',
        )}
      >
        <span className={cn('mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full', style.className)}>
          <TypeIcon size={18} />
        </span>

        <span className="min-w-0 flex-1">
          <span className={cn('line-clamp-2 block text-body-sm text-on-surface', !item.read ? 'font-bold' : 'font-medium')}>
            {item.title}
          </span>
          {item.message && (
            <span className="mt-0.5 line-clamp-2 block text-xs text-on-surface-variant">{item.message}</span>
          )}
          <span className="mt-1 block text-[11px] font-medium text-outline">{formatRelativeTime(item.createdAt)}</span>
        </span>

        {!item.read && <span aria-label="Chưa đọc" className="mt-2 size-2.5 shrink-0 rounded-full bg-primary" />}
      </Link>
    </li>
  )
}

// Chuông thông báo + danh sách thả xuống. Chỉ render khi đã đăng nhập (hook sẽ gọi API khi được gắn vào).
function NotificationBell() {
  const [open, setOpen] = useState(false)
  const { items, unreadCount, isLoading, markAsRead, markAllAsRead } = useNotifications()

  function handleOpen(item) {
    if (!item.read) markAsRead(item.id)
    setOpen(false)
  }

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger
        aria-label={unreadCount > 0 ? `Thông báo, ${unreadCount} chưa đọc` : 'Thông báo'}
        className="relative flex size-10 cursor-pointer items-center justify-center rounded-full text-on-surface-variant transition-colors hover:bg-surface-container-low hover:text-primary data-popup-open:bg-surface-container-low data-popup-open:text-primary"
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
        <Popover.Positioner side="bottom" align="end" sideOffset={10} className="z-60">
          <Popover.Popup className="w-[min(24rem,calc(100vw-2rem))] overflow-hidden rounded-xl border border-surface-dim/60 bg-card shadow-xl outline-none animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between gap-3 border-b border-surface-dim/50 px-4 py-3">
              <Popover.Title className="text-title-md font-bold text-on-surface">Thông báo</Popover.Title>

              <button
                type="button"
                onClick={markAllAsRead}
                disabled={unreadCount === 0}
                className="flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-secondary transition-colors hover:text-on-secondary-fixed-variant disabled:cursor-not-allowed disabled:opacity-40"
              >
                <CheckCheck size={16} />
                Đánh dấu đã đọc tất cả
              </button>
            </div>

            <div className="max-h-[min(24rem,60vh)] overflow-y-auto">
              {isLoading ? (
                <div aria-busy="true" className="space-y-4 p-4">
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
              ) : items.length === 0 ? (
                <div className="flex flex-col items-center px-6 py-10 text-center">
                  <div className="mb-3 flex size-12 items-center justify-center rounded-full bg-surface-container-low text-outline">
                    <BellOff size={24} />
                  </div>
                  <p className="text-body-md font-semibold text-on-surface">Bạn chưa có thông báo nào</p>
                  <p className="mt-1 text-body-sm text-on-surface-variant">
                    Lịch thi đấu, kết quả và bình luận mới sẽ hiện ở đây.
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-surface-dim/40">
                  {items.map((item) => (
                    <NotificationRow key={item.id} item={item} onOpen={handleOpen} />
                  ))}
                </ul>
              )}
            </div>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  )
}

export default NotificationBell